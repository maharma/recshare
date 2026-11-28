import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Lock, MapPin, Pencil, Send, Trash2 } from "lucide-react";
import clsx from "clsx";
import { deleteRecommendation } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { asRecs, likedIds, listRecipients, marksFor } from "@/lib/queries";
import { isCoverUrl } from "@/lib/books";
import { mapsUrl } from "@/lib/places";
import { categoryMeta, REC_DETAIL_SELECT, type Author } from "@/lib/types";
import { displayName, hostOf, timeAgo } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { ConfirmButton } from "@/components/ConfirmButton";
import { LikeButton } from "@/components/LikeButton";
import { MarkButtons } from "@/components/MarkButtons";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { Stars } from "@/components/Stars";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RecPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, user } = await getSession();

  const { data } = await supabase.from("recommendations").select(REC_DETAIL_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound(); // missing, or not sent to you
  const [rec] = asRecs([data]);

  const mine = rec.user_id === user.id;
  const [liked, { data: likerRows }, recipients, marks, { count: unreadNotes }] = await Promise.all([
    likedIds(supabase, user.id, [rec.id]),
    supabase
      .from("recommendation_likes")
      .select("user:profiles(id, display_name, avatar_url)")
      .eq("recommendation_id", rec.id)
      .order("created_at", { ascending: false })
      .limit(20),
    mine ? listRecipients(supabase, rec.id) : Promise.resolve([] as Author[]),
    mine ? Promise.resolve(new Map<string, "watch" | "ignore">()) : marksFor(supabase, user.id, [rec.id]),
    // An unread "sent you a recommendation" notification for this one gets marked read below.
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("recommendation_id", rec.id)
      .is("read_at", null),
  ]);
  const likers = ((likerRows ?? []) as unknown as { user: Author | null }[]).flatMap((r) => (r.user ? [r.user] : []));
  const cat = categoryMeta(rec.category);

  return (
    <div className="space-y-4">
      <MarkNotificationsRead unread={unreadNotes ?? 0} recommendationId={rec.id} />
      <Link href={mine ? "/me" : "/"} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Back
      </Link>

      <article className="card overflow-hidden">
        {rec.image_url && (
          <img
            src={rec.image_url}
            alt=""
            // Book covers are tall, so show them whole instead of cropping.
            className={clsx("max-h-[28rem] w-full bg-soft", isCoverUrl(rec.image_url) ? "object-contain" : "object-cover")}
          />
        )}
        <div className="space-y-4 p-5">
          <Link href={mine ? "/me" : `/u/${rec.user_id}`} className="flex items-center gap-3">
            <Avatar user={rec.author} />
            <div className="min-w-0">
              <p className="truncate font-medium">{mine ? "You" : displayName(rec.author)} recommended</p>
              <p className="text-xs text-muted">
                {timeAgo(rec.created_at)}
                {!mine && " · sent to you"}
              </p>
            </div>
          </Link>

          <div>
            <p className="mb-1 text-sm font-medium text-muted">
              {cat.emoji} {cat.label}
            </p>
            <h1 className="text-2xl leading-tight font-bold tracking-tight">{rec.title}</h1>
            {rec.rating ? (
              <div className="mt-2">
                <Stars rating={rec.rating} size={18} />
              </div>
            ) : null}
          </div>

          {rec.description && <p className="leading-relaxed whitespace-pre-wrap">{rec.description}</p>}

          {(rec.location_text || rec.place_id || rec.link_url) && (
            <div className="space-y-2 text-sm">
              {(rec.location_text || rec.place_id) && (
                <a
                  href={mapsUrl(rec.title, rec.location_text, rec.place_id ?? null)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-muted hover:text-ink"
                >
                  <MapPin size={16} /> {rec.location_text || "Open in Google Maps"}
                </a>
              )}
              {rec.link_url && (
                <a
                  href={rec.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 font-medium text-accent"
                >
                  <ExternalLink size={16} /> {hostOf(rec.link_url)}
                </a>
              )}
            </div>
          )}

          {mine && (
            <p className="flex items-start gap-2 text-sm text-muted">
              {recipients.length ? (
                <>
                  <Send size={16} className="mt-0.5 shrink-0" />
                  <span>Sent to {recipients.map((r) => displayName(r)).join(", ")}</span>
                </>
              ) : (
                <>
                  <Lock size={16} className="mt-0.5 shrink-0" />
                  <span>
                    Not sent to anyone yet.{" "}
                    <Link href={`/r/${rec.id}/edit`} className="font-medium text-accent">
                      Pick friends
                    </Link>
                  </span>
                </>
              )}
            </p>
          )}

          <div className="flex items-center gap-2 border-t border-line pt-3">
            <LikeButton id={rec.id} liked={liked.has(rec.id)} count={rec.likes?.[0]?.count ?? 0} />
            {!mine && <MarkButtons id={rec.id} mark={marks.get(rec.id) ?? null} />}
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
        </div>
      </article>
    </div>
  );
}
