// Server-side Web Push. Uses the Supabase secret key, so import this only from server code (actions, routes).
import webpush, { WebPushError } from "web-push";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { asNotifications, notificationParts } from "@/lib/notifications";
import { NOTIFICATION_SELECT, type AppNotification } from "@/lib/types";

/** What the service worker receives and shows (see public/sw.js). */
export type PushPayload = { title: string; body: string; url: string; tag: string; badge?: number };

export type PushSubscriptionInput = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Only ever send to the browsers' push services, never to an arbitrary URL someone registered. */
const PUSH_HOSTS = ["googleapis.com", "mozilla.com", "push.apple.com", "notify.windows.com"];

/** Notifications older than this when claimed aren't pushed (they'd be stale news). */
const MAX_AGE_MS = 10 * 60_000;

let vapidSet = false;

const env = (name: string) => process.env[name]?.trim() || undefined;

/** Server Supabase client that bypasses RLS, or null when push isn't (correctly) configured here. */
export function pushAdmin(): SupabaseClient | null {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const secret = env("SUPABASE_SECRET_KEY");
  const publicKey = env("NEXT_PUBLIC_VAPID_PUBLIC_KEY");
  const privateKey = env("VAPID_PRIVATE_KEY");
  if (!url || !secret || !publicKey || !privateKey) return null;
  if (!vapidSet) {
    try {
      webpush.setVapidDetails(env("VAPID_SUBJECT") || "https://www.gotipster.app", publicKey, privateKey);
    } catch (e) {
      console.error("Push disabled: VAPID keys are invalid:", e instanceof Error ? e.message : e);
      return null;
    }
    vapidSet = true;
  }
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function isValidSubscription(sub: unknown): sub is PushSubscriptionInput {
  const s = sub as PushSubscriptionInput | null;
  if (typeof s?.endpoint !== "string" || s.endpoint.length > 1000) return false;
  if (typeof s.keys?.p256dh !== "string" || s.keys.p256dh.length > 200) return false;
  if (typeof s.keys?.auth !== "string" || s.keys.auth.length > 100) return false;
  try {
    const u = new URL(s.endpoint);
    return u.protocol === "https:" && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function payloadFor(n: AppNotification, badge: number): PushPayload {
  const p = notificationParts(n);
  const rest = "title" in p ? `${p.text} ${p.title} ${p.after}` : p.text;
  return {
    title: p.who,
    body: rest.charAt(0).toUpperCase() + rest.slice(1),
    // Friend requests open the list, where they can be accepted.
    url: n.kind === "recommendation" && n.recommendation ? `/r/${n.recommendation.id}` : "/notifications",
    tag: n.id,
    badge,
  };
}

type SubRow = { endpoint: string; user_id: string; p256dh: string; auth: string };

/** Sends one payload to each subscription, dropping subscriptions the push service says are gone. */
async function sendAll(admin: SupabaseClient, subs: SubRow[], payloadOf: (s: SubRow) => PushPayload) {
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payloadOf(s)),
          { TTL: 24 * 3600, urgency: "normal" },
        );
        sent++;
      } catch (e) {
        if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.endpoint);
        else console.error("push failed", e instanceof WebPushError ? `${e.statusCode} ${e.body}` : e);
      }
    }),
  );
  if (gone.length) await admin.from("push_subscriptions").delete().in("endpoint", gone);
  return sent;
}

/**
 * Pushes the notifications that `actorId` just caused (friend request sent or accepted, recommendation sent)
 * to the recipients' devices. Each notification is claimed once via `pushed_at`, so calling this more than
 * once is harmless. Call it after the action that created the notifications, e.g. inside `after()`.
 */
export async function pushNotificationsFrom(actorId: string) {
  const admin = pushAdmin();
  if (!admin) return;

  const { data, error } = await admin
    .from("notifications")
    .update({ pushed_at: new Date().toISOString() })
    .eq("actor_id", actorId)
    .is("pushed_at", null)
    .gte("created_at", new Date(Date.now() - MAX_AGE_MS).toISOString())
    .select(`${NOTIFICATION_SELECT}, user_id`);
  if (error) return console.error("push claim failed", error.message);
  const items = asNotifications(data) as (AppNotification & { user_id: string })[];
  if (!items.length) return;

  const userIds = [...new Set(items.map((n) => n.user_id))];
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("endpoint, user_id, p256dh, auth")
    .in("user_id", userIds);
  if (!subs?.length) return;

  // Unread count per person, for the badge on the app icon.
  const unread = new Map<string, number>();
  await Promise.all(
    userIds.map(async (id) => {
      const { count } = await admin
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", id)
        .is("read_at", null);
      unread.set(id, count ?? 0);
    }),
  );

  await Promise.all(
    items.map((n) =>
      sendAll(
        admin,
        (subs as SubRow[]).filter((s) => s.user_id === n.user_id),
        () => payloadFor(n, unread.get(n.user_id) ?? 0),
      ),
    ),
  );
}

/** Sends a test notification to all of a person's devices. Returns how many it reached. */
export async function pushTest(userId: string) {
  const admin = pushAdmin();
  if (!admin) return 0;
  const { data: subs } = await admin.from("push_subscriptions").select("endpoint, user_id, p256dh, auth").eq("user_id", userId);
  return sendAll(admin, (subs ?? []) as SubRow[], () => ({
    title: "Tipster",
    body: "Notifications are working on this device 🎉",
    url: "/notifications",
    tag: "test",
  }));
}
