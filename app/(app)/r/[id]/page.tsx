import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Bookmark, EyeOff, Heart, Link2, Pencil, Send, Trash2 } from "lucide-react";
import { deleteRecommendation } from "@/lib/actions";
import { getOptionalSession } from "@/lib/session";
import { asRecs, getPublicRec, likedIds, listRecipients, marksFor } from "@/lib/queries";
import { loginHref } from "@/lib/returnTo";
import { categoryMeta, REC_SELECT, type Author, type Recipient, type Recommendation } from "@/lib/types";
import { displayName, timeAgo } from "@/lib/format";
import { ConfirmButton } from "@/components/ConfirmButton";
import { LikeButton } from "@/components/LikeButton";
import { LinkPending } from "@/components/LinkPending";
import { MarkButtons } from "@/components/MarkButtons";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { RecArticle } from "@/components/RecArticle";
import { RecordView } from "@/components/RecordView";
import { SendLink } from "@/components/SendLink";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { VisibilityToggle } from "@/components/VisibilityToggle";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

/** Link previews (WhatsApp, Messages, …) show a public recommendation's title; private ones stay generic. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const rec = UUID.test(id) ? await getPublicRec(id) : null;
  if (!rec) return { title: "Recommendation · Tipster" };
  const by = displayName(rec.author);
  const title = `${rec.title} · recommended by ${by}`;
  const description =
    rec.description?.slice(0, 200) || `${by} recommends this ${categoryMeta(rec.category).label.toLowerCase()} on Tipster.`;
  return {
    title: `${title} · Tipster`,
    description,
    openGraph: { type: "article", siteName: "Tipster", title, description, url: `/r/${rec.id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function RecPage({ params, searchParams }: Props) {
  const { id } = await params;
  // Opened from Explore rather than from a link someone shared.
  const fromExplore = (await searchParams).from === "explore";
  if (!UUID.test(id)) notFound();
  const session = await getOptionalSession();
  if (!session) {
    const rec = await getPublicRec(id);
    // Private (perhaps sent to them) or gone: signing in may get them in.
    if (!rec) redirect(loginHref(`/r/${id}`));
    return <SignedOutRec rec={rec} />;
  }
  const { supabase, user } = session;

  const { data } = await supabase.from("recommendations").select(REC_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound(); // missing, or not sent to you
  const [rec] = asRecs([data]);

  const mine = rec.user_id === user.id;
  const [liked, { data: likerRows }, recipients, marks, { count: unreadNotes }, { data: received }] = await Promise.all([
    likedIds(supabase, user.id, [rec.id]),
    supabase
      .from("recommendation_likes")
      .select("user:profiles(id, display_name, avatar_url)")
      .eq("recommendation_id", rec.id)
      .order("created_at", { ascending: false })
      .limit(20),
    mine ? listRecipients(supabase, rec.id) : Promise.resolve([] as Recipient[]),
    mine ? Promise.resolve(new Map<string, "watch" | "ignore">()) : marksFor(supabase, user.id, [rec.id]),
    // An unread "sent you a recommendation" notification for this one gets marked read below.
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("recommendation_id", rec.id)
      .is("read_at", null),
    // When it was sent to you, or you first opened its link (no row for your own).
    supabase
      .from("recommendation_recipients")
      .select("created_at, via_link")
      .eq("recommendation_id", rec.id)
      .eq("recipient_id", user.id)
      .maybeSingle(),
  ]);
  const likers = ((likerRows ?? []) as unknown as { user: Author | null }[]).flatMap((r) => (r.user ? [r.user] : []));

  // Opened someone's shared link (WhatsApp, Messages, …): keep it in your feed, and let its author see you have it.
  // Browsing Explore doesn't: nobody shared it with you.
  let got = received as { created_at: string; via_link: boolean } | null;
  if (!mine && !got && rec.is_public && !fromExplore) {
    const { error } = await supabase.rpc("open_shared_recommendation", { rec_id: rec.id });
    if (!error) got = { created_at: new Date().toISOString(), via_link: true };
  }
  const sentTo = recipients.filter((r) => !r.via_link);
  const openedBy = recipients.filter((r) => r.via_link);

  return (
    <div className="space-y-4">
      <MarkNotificationsRead unread={unreadNotes ?? 0} recommendationId={rec.id} />
      {!mine && rec.is_public && <RecordView id={rec.id} />}
      <Link href={fromExplore ? "/explore" : mine ? "/me" : "/"} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Back
      </Link>

      <RecArticle
        rec={rec}
        byline={mine ? "You" : displayName(rec.author)}
        when={`${timeAgo(got?.created_at ?? rec.created_at)}${got ? (got.via_link ? " · shared with you" : " · sent to you") : ""}`}
        authorHref={mine ? "/me" : `/u/${rec.user_id}`}
      >
        {mine && (
          <div className="space-y-2 text-sm text-muted">
            <p className="flex items-start gap-2">
              <Send size={16} className="mt-0.5 shrink-0" />
              <span>
                {sentTo.length
                  ? `Sent to ${sentTo.map((r) => displayName(r)).join(", ")}`
                  : "Not sent to any friends yet."}{" "}
                <Link href={`/r/${rec.id}/send`} className="font-medium whitespace-nowrap text-accent">
                  {sentTo.length ? "Send to more" : "Pick friends"}
                  <LinkPending />
                </Link>
              </span>
            </p>
            {openedBy.length > 0 && (
              <p className="flex items-start gap-2">
                <Link2 size={16} className="mt-0.5 shrink-0" />
                <span>Opened from your link by {openedBy.map((r) => displayName(r)).join(", ")}</span>
              </p>
            )}
            <VisibilityToggle id={rec.id} title={rec.title} isPublic={rec.is_public} />
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-line pt-3">
          <LikeButton id={rec.id} liked={liked.has(rec.id)} count={rec.likes?.[0]?.count ?? 0} />
          {!mine && <MarkButtons id={rec.id} mark={marks.get(rec.id) ?? null} />}
          {!mine && <SendLink id={rec.id} title={rec.title} />}
          {!mine && rec.is_public && <ShareLinkButton id={rec.id} title={rec.title} />}
          {likers.length > 0 && (
            <p className="min-w-0 truncate text-sm text-muted">
              Liked by {likers.map((l) => (l.id === user.id ? "you" : displayName(l))).slice(0, 3).join(", ")}
              {likers.length > 3 && ` and ${(rec.likes?.[0]?.count ?? likers.length) - 3} more`}
            </p>
          )}
          {mine && (
            <div className="ml-auto flex shrink-0 gap-2">
              <Link href={`/r/${rec.id}/edit`} className="btn-ghost px-3 py-2" aria-label="Edit">
                <Pencil size={16} />
              </Link>
              <form action={deleteRecommendation}>
                <input type="hidden" name="id" value={rec.id} />
                <ConfirmButton
                  variant="ghost"
                  className="px-3 py-2 text-danger"
                  aria-label="Delete"
                  message="Delete this recommendation? This can't be undone."
                >
                  <Trash2 size={16} />
                </ConfirmButton>
              </form>
            </div>
          )}
        </div>
      </RecArticle>
    </div>
  );
}

/** A public recommendation for someone who isn't signed in: everything to see, and each action asks them to sign in. */
function SignedOutRec({ rec }: { rec: Recommendation }) {
  const signIn = loginHref(`/r/${rec.id}`);
  const likes = rec.likes?.[0]?.count ?? 0;
  const pill = "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-muted transition hover:text-ink";

  return (
    <div className="space-y-4">
      <RecordView id={rec.id} />
      <RecArticle rec={rec} byline={displayName(rec.author)} when={timeAgo(rec.created_at)}>
        <div className="flex items-center gap-2 border-t border-line pt-3">
          <Link href={signIn} className={pill} aria-label="Sign in to like this">
            <Heart size={18} />
            {likes > 0 && <span className="tabular-nums">{likes}</span>}
          </Link>
          <Link href={signIn} className={pill} aria-label="Sign in to add this to your watch list">
            <Bookmark size={18} />
            <span className="hidden sm:inline">Watch list</span>
          </Link>
          <Link href={signIn} className={pill} aria-label="Sign in to ignore this">
            <EyeOff size={18} />
            <span className="hidden sm:inline">Ignore</span>
          </Link>
          <Link href={signIn} className={pill} aria-label="Sign in to send this to friends">
            <Send size={17} /> Send
          </Link>
        </div>
      </RecArticle>

      <div className="card p-5 text-center">
        <p className="font-semibold">{displayName(rec.author)} shared this on Tipster</p>
        <p className="mt-1 text-sm text-balance text-muted">
          Sign in to like it, save it to your watch list or send it to your friends. New here? Signing in creates your
          account.
        </p>
        <Link href={signIn} className="btn-primary mt-4">
          Sign in to Tipster
        </Link>
      </div>
    </div>
  );
}
