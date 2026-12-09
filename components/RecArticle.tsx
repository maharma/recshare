import Link from "next/link";
import { ExternalLink, MapPin } from "lucide-react";
import { categoryMeta, type Recommendation } from "@/lib/types";
import { hostOf } from "@/lib/format";
import { Avatar } from "./Avatar";
import { PhotoCarousel } from "./PhotoCarousel";
import { Stars } from "./Stars";

/** A recommendation's full page: photos, who recommended it, and the details. `children` go below (actions etc). */
export function RecArticle({
  rec,
  byline,
  when,
  authorHref,
  children,
}: {
  rec: Recommendation;
  /** Who recommended it: "You", or their name. */
  byline: string;
  when: string;
  /** Where tapping the author goes; omit to make it plain text. */
  authorHref?: string;
  children?: React.ReactNode;
}) {
  const cat = categoryMeta(rec.category);
  const author = (
    <>
      <Avatar user={rec.author} />
      <div className="min-w-0">
        <p className="truncate font-medium">{byline} recommended</p>
        <p className="text-xs text-muted">{when}</p>
      </div>
    </>
  );

  return (
    <article className="card overflow-hidden">
      {rec.image_urls.length > 1 ? (
        <PhotoCarousel urls={rec.image_urls} />
      ) : rec.image_urls.length === 1 ? (
        <img src={rec.image_urls[0]} alt="" className="max-h-[28rem] w-full bg-soft object-cover" />
      ) : null}
      <div className="space-y-4 p-5">
        {authorHref ? (
          <Link href={authorHref} className="flex items-center gap-3">
            {author}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{author}</div>
        )}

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

        {(rec.location_text || rec.link_url) && (
          <div className="space-y-2 text-sm">
            {rec.location_text && (
              <a
                // An event's title isn't somewhere on the map, so look up just the venue.
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rec.category === "event" ? rec.location_text : `${rec.title}, ${rec.location_text}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-muted hover:text-ink"
              >
                <MapPin size={16} /> {rec.location_text}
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

        {children}
      </div>
    </article>
  );
}
