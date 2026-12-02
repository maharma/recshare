// Server-side email through Resend. Uses the Supabase secret key, so import this only from server code (actions, routes).
import { iconSrc } from "@/lib/appIcon";
import { displayName } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { categoryMeta, type AppNotification } from "@/lib/types";

const FROM = "Tipster <no-reply@gotipster.app>";

/**
 * Most emails in any 24 hours, across everyone. Resend's free plan allows 100 emails a day and sign-in emails come
 * out of the same allowance, so this leaves room for people to sign in.
 */
const DEFAULT_DAILY_LIMIT = 60;

/** Most emails one person's actions can cause in any 24 hours. */
const SENDER_DAILY_LIMIT = 30;

/**
 * Friend emails of one kind from the same person to the same person are at least this far apart: anyone can send a
 * request to a stranger, cancel it and send it again.
 */
const FRIEND_GAP_MS = 7 * 24 * 3600_000;

/** Resend's limit on emails per batch request. */
const MAX_BATCH = 100;

/** Notifications older than this aren't emailed (they'd be stale news). */
const MAX_AGE_MS = 10 * 60_000;

const MAX_QUOTE_CHARS = 240;

/** Most names listed in one friend request reminder. */
const MAX_REMINDER_NAMES = 5;

const env = (name: string) => process.env[name]?.trim() || undefined;

const dailyLimit = () => Number(env("EMAIL_DAILY_LIMIT")) || DEFAULT_DAILY_LIMIT;

export type EmailNotification = {
  user_id: string;
  kind: AppNotification["kind"];
  actor: { id: string; display_name: string | null } | null;
  friendship: { status: "pending" | "accepted" } | null;
  recommendation: {
    id: string;
    title: string;
    category: string;
    description: string | null;
    rating: number | null;
  } | null;
};

const EMAIL_SELECT =
  "user_id, kind, actor:profiles!notifications_actor_id_fkey(id, display_name), friendship:friendships(status), recommendation:recommendations(id, title, category, description, rating)";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** One line of plain text, for subjects and headings. */
const oneLine = (s: string) => s.replace(/[\s\p{Cc}]+/gu, " ").trim();

/** A name that mail apps won't turn into a link ("evil.com" -> "evil. com"): requests can come from strangers. */
const nameText = (s: string) => oneLine(s).replace(/([.:/@])(?=[^\s])/g, "$1 ");

type Content = {
  subject: string;
  heading: string;
  /** Extra lines under the heading, as HTML (already escaped) and as text. */
  card?: { html: string; text: string };
  button: { label: string; path: string };
  reason: string;
};

function friendContent(kind: "friend_request" | "friend_accepted", name: string, actorId: string): Content {
  return kind === "friend_request"
    ? {
        subject: `${name} wants to be friends on Tipster`,
        heading: `${name} sent you a friend request`,
        button: { label: "See request", path: "/notifications" }, // where it can be accepted
        reason: "You got this because someone sent you a friend request on Tipster.",
      }
    : {
        subject: `${name} accepted your friend request`,
        heading: `You and ${name} are now friends`,
        button: { label: "See profile", path: `/u/${actorId}` },
        reason: "You got this because someone accepted your friend request on Tipster.",
      };
}

function recommendationContent(name: string, rec: NonNullable<EmailNotification["recommendation"]>): Content {
  const cat = categoryMeta(rec.category);
  const title = oneLine(rec.title);
  const why = rec.description?.trim() ?? "";
  const quote = [...why].length > MAX_QUOTE_CHARS ? `${[...why].slice(0, MAX_QUOTE_CHARS).join("").trimEnd()}…` : why;
  const stars = rec.rating ? "★".repeat(rec.rating) + "☆".repeat(5 - rec.rating) : "";
  return {
    subject: `${name} recommended ${cat.emoji} ${title}`,
    heading: `${name} recommended something to you`,
    card: {
      html: [
        `<p style="margin:0 0 4px;font-size:13px;line-height:18px;color:#78716c;">${cat.emoji} ${cat.label}</p>`,
        `<p style="margin:0;font-size:18px;line-height:26px;font-weight:700;color:#1c1917;word-break:break-word;">${escapeHtml(title)}</p>`,
        ...(stars ? [`<p style="margin:4px 0 0;font-size:16px;line-height:22px;color:#e8590c;">${stars}</p>`] : []),
        ...(quote
          ? [
              `<p style="margin:10px 0 0;font-size:15px;line-height:22px;color:#57534e;word-break:break-word;">${escapeHtml(quote).replace(/\r?\n/g, "<br>")}</p>`,
            ]
          : []),
      ].join("\n"),
      text: [`${cat.emoji} ${title} (${cat.label})`, ...(stars ? [stars] : []), ...(quote ? ["", `"${quote}"`] : [])].join(
        "\n",
      ),
    },
    button: { label: "See recommendation", path: `/r/${rec.id}` },
    reason: "You got this because a friend sent you a recommendation on Tipster.",
  };
}

/** What to email about a notification, or null if it no longer applies (cancelled, deleted, already answered). */
function contentFor(n: EmailNotification): Content | null {
  if (!n.actor) return null;
  const name = nameText(displayName(n.actor));
  switch (n.kind) {
    case "friend_request":
      return n.friendship?.status === "pending" ? friendContent(n.kind, name, n.actor.id) : null;
    case "friend_accepted":
      return n.friendship?.status === "accepted" ? friendContent(n.kind, name, n.actor.id) : null;
    case "recommendation":
      return n.recommendation ? recommendationContent(name, n.recommendation) : null;
  }
}

/** A reminder about friend requests still waiting for an answer, oldest first (a name is null if it isn't set). */
function reminderContent(requesterNames: (string | null)[]): Content {
  const names = requesterNames.map((display_name) => nameText(displayName({ display_name })));
  const path = "/friends"; // lists every waiting request, however old
  if (names.length === 1) {
    return {
      subject: `Reminder: ${names[0]} wants to be friends on Tipster`,
      heading: `${names[0]} is waiting for your answer`,
      button: { label: "See request", path },
      reason: "You got this because you have a friend request waiting on Tipster. We only send one reminder about it.",
    };
  }
  const shown = names.slice(0, MAX_REMINDER_NAMES);
  if (names.length > shown.length) shown.push(`and ${names.length - shown.length} more`);
  return {
    subject: `Reminder: ${names.length} friend requests on Tipster`,
    heading: `${names.length} people are waiting for your answer`,
    card: {
      html: shown
        .map(
          (line) =>
            `<p style="margin:0;font-size:15px;line-height:24px;color:#1c1917;word-break:break-word;">${escapeHtml(line)}</p>`,
        )
        .join("\n"),
      text: shown.join("\n"),
    },
    button: { label: "See requests", path },
    reason: "You got this because you have friend requests waiting on Tipster. We only send one reminder about each.",
  };
}

/** The email about a notification (without who it's from and to), or null if it no longer applies. */
export function notificationEmail(n: EmailNotification, siteUrl: string, unsubscribeToken: string) {
  const c = contentFor(n);
  return c && renderEmail(c, siteUrl, unsubscribeToken);
}

function renderEmail(c: Content, siteUrl: string, unsubscribeToken: string) {
  const url = siteUrl + c.button.path;
  const unsubscribeUrl = `${siteUrl}/email/unsubscribe?token=${unsubscribeToken}`;

  const text = [
    c.heading,
    ...(c.card ? ["", c.card.text] : []),
    "",
    `${c.button.label}: ${url}`,
    "",
    c.reason,
    `Stop these emails: ${unsubscribeUrl}`,
  ].join("\n");

  const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(c.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#faf8f5;${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#faf8f5;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;">
<tr><td align="center" style="padding:32px 32px 8px;"><img src="${siteUrl}${iconSrc("192.png")}" width="48" height="48" alt="" style="border:0;border-radius:11px;background-color:#e8590c;"><br><span style="font-size:26px;line-height:38px;font-weight:800;color:#1c1917;letter-spacing:-0.5px;">Tipster</span></td></tr>
<tr><td align="center" style="padding:16px 32px 0;"><h1 style="margin:0;font-size:20px;line-height:28px;font-weight:700;color:#1c1917;word-break:break-word;">${escapeHtml(c.heading)}</h1></td></tr>${
    c.card
      ? `
<tr><td style="padding:20px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f2ee;border-radius:8px;">
<tr><td style="padding:20px 24px;">
${c.card.html}
</td></tr>
</table>
</td></tr>`
      : ""
  }
<tr><td align="center" style="padding:24px 32px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#c2410c" style="border-radius:8px;">
<a href="${url}" target="_blank" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${c.button.label}</a>
</td></tr></table>
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td align="center" style="padding:20px 32px;"><p style="margin:0;font-size:12px;line-height:18px;color:#78716c;">${c.reason}<br><a href="${unsubscribeUrl}" style="color:#78716c;text-decoration:underline;">Stop these emails</a></p></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return {
    subject: c.subject,
    html,
    text,
    headers: {
      // Lets mail apps show their own unsubscribe button (RFC 8058).
      "List-Unsubscribe": `<${siteUrl}/email/unsubscribe/confirm?token=${unsubscribeToken}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/**
 * Emails the notifications that `actorId` just caused (friend request sent or accepted, recommendation sent) to the
 * people they're for. Each is claimed once via `emailed_at`, so calling this more than once is harmless. Does nothing
 * unless RESEND_API_KEY and SITE_URL are both set, so a development machine never emails real people by accident.
 */
export async function emailNotificationsFrom(actorId: string) {
  const apiKey = env("RESEND_API_KEY");
  const siteUrl = env("SITE_URL")?.replace(/\/+$/, "");
  const admin = createAdminClient();
  if (!apiKey || !siteUrl || !admin) return;
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

  const { data: waiting, error } = await admin
    .from("notifications")
    .select("id, user_id, kind")
    .eq("actor_id", actorId)
    .is("emailed_at", null)
    .gte("created_at", ago(MAX_AGE_MS));
  if (error) return console.error("email lookup failed", error.message);
  if (!waiting?.length) return;

  // Who wants these emails, and the address they sign in with. Not profile_contacts.email: people who sign in by
  // phone can type any address there, and it might be someone else's.
  const { data: wants, error: prefError } = await admin
    .from("profile_contacts")
    .select("user_id, unsubscribe_token")
    .in("user_id", [...new Set(waiting.map((n) => n.user_id as string))])
    .eq("email_notifications", true);
  if (prefError) return console.error("email preferences failed", prefError.message);
  const people = new Map<string, { email: string; token: string }>();
  await Promise.all(
    (wants ?? []).map(async (p) => {
      const { data } = await admin.auth.admin.getUserById(p.user_id);
      if (data.user?.email && data.user.email_confirmed_at)
        people.set(p.user_id, { email: data.user.email, token: p.unsubscribe_token });
    }),
  );

  // Limits: overall, for this sender, and between this sender and each person for friend emails.
  const day = ago(24 * 3600_000);
  const [all, mine, friendly] = await Promise.all([
    admin.from("sent_emails").select("id", { count: "exact", head: true }).gte("sent_at", day),
    admin.from("sent_emails").select("id", { count: "exact", head: true }).eq("actor_id", actorId).gte("sent_at", day),
    admin
      .from("sent_emails")
      .select("user_id, kind")
      .eq("actor_id", actorId)
      .neq("kind", "recommendation")
      .gte("sent_at", ago(FRIEND_GAP_MS)),
  ]);
  const limitError = all.error ?? mine.error ?? friendly.error;
  if (limitError) return console.error("email limits failed", limitError.message);
  const left = Math.max(
    0,
    Math.min(
      dailyLimit() - (all.count ?? 0),
      SENDER_DAILY_LIMIT - (mine.count ?? 0),
      MAX_BATCH,
    ),
  );

  const recent = new Set((friendly.data ?? []).map((s) => `${s.user_id} ${s.kind}`));
  const wanted = waiting.filter((n) => {
    if (!people.has(n.user_id)) return false;
    if (n.kind === "recommendation") return true;
    const key = `${n.user_id} ${n.kind}`;
    if (recent.has(key)) return false;
    recent.add(key);
    return true;
  });
  const ids = wanted.slice(0, left).map((n) => n.id as string);
  if (ids.length < wanted.length) console.warn(`email limit: skipped ${wanted.length - ids.length}`);
  if (!ids.length) return;

  const { data: claimed, error: claimError } = await admin
    .from("notifications")
    .update({ emailed_at: new Date().toISOString() })
    .in("id", ids)
    .is("emailed_at", null)
    .select(EMAIL_SELECT);
  if (claimError) return console.error("email claim failed", claimError.message);

  const emails = ((claimed ?? []) as unknown as EmailNotification[]).flatMap((n) => {
    const person = people.get(n.user_id);
    const email = person && notificationEmail(n, siteUrl, person.token);
    // One email per person, so nobody sees who else it was sent to.
    return email ? [{ n, message: { from: FROM, to: [person.email], ...email } }] : [];
  });
  if (!emails.length) return;

  // Logged before sending: an email that isn't counted could get round the limits.
  const { error: logError } = await admin
    .from("sent_emails")
    .insert(emails.map(({ n }) => ({ actor_id: actorId, user_id: n.user_id, kind: n.kind })));
  if (logError) return console.error("email log failed", logError.message);

  await sendBatch(
    apiKey,
    emails.map((e) => e.message),
  );
}

type Message = { from: string; to: string[] } & ReturnType<typeof renderEmail>;

/**
 * Sends up to MAX_BATCH emails. "refused": Resend turned them all away for a reason that isn't about these emails (out
 * of quota, bad key), so none went out and they can be tried again. "failed": something else, so some may have gone out.
 */
async function sendBatch(apiKey: string, messages: Message[]): Promise<"sent" | "refused" | "failed"> {
  try {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "sent";
    console.error("email send failed", res.status, (await res.text()).slice(0, 300));
    return [401, 403, 429].includes(res.status) ? "refused" : "failed";
  } catch (e) {
    console.error("email send failed", e instanceof Error ? e.message : e);
    return "failed";
  }
}

type Reminder = {
  sent_email_id: number;
  email: string;
  unsubscribe_token: string;
  requester_names: (string | null)[];
};

/**
 * Emails people about friend requests that have waited a few days, once per request. The database decides who, within
 * the limits (claim_friend_reminders). Safe to run again: reminders already claimed aren't sent twice, and any that
 * were missed go out next time. Like the emails above, it does nothing unless RESEND_API_KEY and SITE_URL are set.
 */
export async function sendFriendReminders(): Promise<{ sent: number } | { error: string }> {
  const apiKey = env("RESEND_API_KEY");
  const siteUrl = env("SITE_URL")?.replace(/\/+$/, "");
  const admin = createAdminClient();
  if (!apiKey || !siteUrl || !admin) return { sent: 0 };

  const { data, error } = await admin.rpc("claim_friend_reminders", {
    // Reminders get half of this, so never more than fit in one batch.
    daily_limit: Math.min(dailyLimit(), MAX_BATCH * 2),
  });
  if (error) {
    console.error("reminder claim failed", error.message);
    return { error: "claim failed" };
  }
  const reminders = (data ?? []) as Reminder[];
  if (!reminders.length) return { sent: 0 };

  const outcome = await sendBatch(
    apiKey,
    // One email per person, so nobody sees who else it was sent to.
    reminders.map((r) => ({
      from: FROM,
      to: [r.email],
      ...renderEmail(reminderContent(r.requester_names), siteUrl, r.unsubscribe_token),
    })),
  );
  if (outcome === "sent") return { sent: reminders.length };

  if (outcome === "refused") {
    // Nothing went out: take the claims back so the next run tries again.
    const { error: releaseError } = await admin
      .from("sent_emails")
      .delete()
      .in(
        "id",
        reminders.map((r) => r.sent_email_id),
      );
    if (releaseError) console.error("reminder release failed", releaseError.message);
  }
  return { error: `send ${outcome}` };
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Turns these emails off for whoever an unsubscribe link belongs to. Returns whether it worked. */
export async function unsubscribeByToken(token: string | null) {
  const admin = createAdminClient();
  if (!admin || !token || !UUID.test(token)) return false;
  const { data, error } = await admin
    .from("profile_contacts")
    .update({ email_notifications: false })
    .eq("unsubscribe_token", token)
    .select("user_id");
  if (error) console.error("unsubscribe failed", error.message);
  return !error && !!data?.length;
}
