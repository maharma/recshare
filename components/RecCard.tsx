import Link from "next/link";
import { ExternalLink, Eye, Globe, Link2, Lock, MapPin, Send, UserPlus } from "lucide-react";
import type { Recipient, Recommendation } from "@/lib/types";
import { categoryMeta } from "@/lib/types";
import { displayName, hostOf, timeAgo } from "@/lib/format";
import { Avatar } from "./Avatar";
import { LikeButton } from "./LikeButton";
import { LinkPending } from "./LinkPending";
import { MarkButtons, type Mark } from "./MarkButtons";
import { SendLink } from "./SendLink";
import { Stars } from "./Stars";

export function RecCard({
  rec,
  liked,
  showAuthor = true,
  sentTo,
  mark,
  views,
  href = `/r/${rec.id}`,
}: {
  rec: Recommendation;
  liked: boolean;
  showAuthor?: boolean;
  /** For the author's own list: who has the recommendation, with a link to send it to more friends. */
  sentTo?: Recipient[];
  /** For recommendations sent to you: shows watch-list / ignore buttons. Omit to hide them. */
  mark?: Mark;
  /** For Explore: how many times it's been opened. Omit to hide it. */
  views?: number;
  /** Where the card opens; defaults to the recommendation's page. */
  href?: string;
}) {
  const cat = categoryMeta(rec.category);
  const when = rec.sent_at ?? rec.created_at;
  const sent = sentTo?.filter((p) => !p.via_link) ?? [];
  const opened = sentTo?.filter((p) => p.via_link) ?? [];
  const names = (people: Recipient[]) => people.map((p) => displayName(p)).join(", ");
  return (
    <article className="card overflow-hidden">
      {showAuthor && (
        <header className="flex items-center gap-3 px-4 pt-4">
          <Link href={`/u/${rec.user_id}`} className="flex min-w-0 items-center gap-2.5">
            <Avatar user={rec.author} size="sm" />
            <span className="truncate text-sm font-medium">{displayName(rec.author)}</span>
          </Link>
          <span className="ml-auto shrink-0 text-xs text-muted">{timeAgo(when)}</span>
        </header>
      )}

      <Link href={href} className="block px-4 pt-3 pb-1">
        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-muted">
              {cat.emoji} {cat.label}
              {!showAuthor && <span> · {timeAgo(when)}</span>}
            </p>
            <h2 className="text-base leading-snug font-semibold">{rec.title}</h2>
            {rec.rating ? (
              <div className="mt-1">
                <Stars rating={rec.rating} />
              </div>
            ) : null}
            {rec.description && <p className="mt-1.5 line-clamp-3 text-sm text-muted">{rec.description}</p>}
          </div>
          {rec.image_urls.length > 0 && (
            <div className="relative h-20 w-20 shrink-0">
              <img src={rec.image_urls[0]} alt="" className="h-full w-full rounded-xl bg-soft object-cover" />
              {rec.image_urls.length > 1 && (
                <span className="absolute right-1 bottom-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  <span aria-hidden>+{rec.image_urls.length - 1}</span>
                  <span className="sr-only">{rec.image_urls.length} photos</span>
                </span>
              )}
            </div>
          )}
        </div>
      </Link>

      {sentTo && (
        <div className="flex items-center gap-1.5 px-4 pt-1 text-xs text-muted">
          {sent.length || opened.length ? (
            <>
              {sent.length ? <Send size={13} className="shrink-0" /> : <Link2 size={13} className="shrink-0" />}
              <span className="truncate">
                {[sent.length && `To ${names(sent)}`, opened.length && `Link opened by ${names(opened)}`]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </>
          ) : rec.is_public ? (
            <>
              <Globe size={13} className="shrink-0" />
              <span className="truncate">Public link · not sent to friends yet</span>
            </>
          ) : (
            <>
              <Lock size={13} className="shrink-0" />
              <span className="truncate">Private · not sent to anyone yet</span>
            </>
          )}
          <Link
            href={`/r/${rec.id}/send`}
            aria-label={`Send “${rec.title}” to ${sent.length ? "more friends" : "friends"}`}
            className="-my-1 ml-auto inline-flex shrink-0 items-center gap-1 py-1 pl-2 text-sm font-medium text-accent"
          >
            <UserPlus size={14} /> {sent.length ? "Send to more" : "Send"}
            <LinkPending />
          </Link>
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pb-2 text-xs text-muted">
        <LikeButton id={rec.id} liked={liked} count={rec.likes?.[0]?.count ?? 0} />
        {!!views && (
          <span className="inline-flex items-center gap-1.5 px-1 py-1 text-sm">
            <Eye size={18} aria-hidden />
            <span className="tabular-nums">{views}</span>
            <span className="sr-only">{views === 1 ? "view" : "views"}</span>
          </span>
        )}
        {mark !== undefined && <MarkButtons id={rec.id} mark={mark} />}
        {!sentTo && mark !== "ignore" && <SendLink id={rec.id} title={rec.title} />}
        {(rec.location_text || rec.link_url) && (
          // Beside the buttons if there's room to read it, else on its own line.
          <div className="flex min-w-0 flex-1 basis-44 items-center gap-3 pb-1 pl-2 sm:pb-0 sm:pl-0">
            {rec.location_text && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin size={13} className="shrink-0" />
                <span className="truncate">{rec.location_text}</span>
              </span>
            )}
            {rec.link_url && (
              <a
                href={rec.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-1 hover:text-ink"
              >
                <ExternalLink size={13} className="shrink-0" />
                <span className="truncate">{hostOf(rec.link_url)}</span>
              </a>
            )}
          </div>
        )}
      </footer>
    </article>
  );
}
