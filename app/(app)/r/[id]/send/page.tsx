import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Send } from "lucide-react";
import { getSession } from "@/lib/session";
import { asRecs, listFriends, listRecipients, ownVersionOf, recentRecipientIds } from "@/lib/queries";
import { categoryMeta, REC_SELECT } from "@/lib/types";
import { displayName, hostOf } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";
import { SendForm } from "@/components/SendForm";

export const metadata = { title: "Send recommendation · Tipster" };

export default async function SendRecPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getSession();
  const { data } = await supabase.from("recommendations").select(REC_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound(); // missing, or not sent to you
  const [rec] = asRecs([data]);

  // One you received is sent on as your own recommendation: the one you already have of it, or else a new one.
  const mine = rec.user_id === user.id;
  const own = mine ? rec : (await ownVersionOf(supabase, user.id, rec)).own;
  const [friends, recipients, recentIds] = await Promise.all([
    listFriends(supabase, user.id),
    own ? listRecipients(supabase, own.id) : [],
    recentRecipientIds(supabase, user.id),
  ]);
  const has = new Set([...recipients.map((r) => r.id), rec.user_id]); // no need to send it back to its author
  const others = friends.filter((f) => !has.has(f.id));
  const cat = categoryMeta(rec.category);

  return (
    <div className="space-y-5">
      <Link href={`/r/${rec.id}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Back
      </Link>
      <h1 className="text-xl font-bold tracking-tight">{recipients.length ? "Send to more friends" : "Send to friends"}</h1>

      <div className="card space-y-5 p-5">
        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-muted">
              {cat.emoji} {cat.label}
            </p>
            <h2 className="leading-snug font-semibold break-words">{rec.title}</h2>
            {own?.description && <p className="mt-1.5 line-clamp-3 text-sm text-muted">{own.description}</p>}
            {(rec.location_text || rec.link_url) && (
              <div className="mt-2 space-y-1 text-sm text-muted">
                {rec.location_text && (
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="shrink-0" />
                    <span className="truncate">{rec.location_text}</span>
                  </p>
                )}
                {rec.link_url && (
                  <p className="flex items-center gap-2">
                    <ExternalLink size={16} className="shrink-0" />
                    <span className="truncate">{hostOf(rec.link_url)}</span>
                  </p>
                )}
              </div>
            )}
            {recipients.length > 0 && (
              <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                <Send size={16} className="mt-0.5 shrink-0" />
                <span>Already shared with {recipients.map((r) => displayName(r)).join(", ")}</span>
              </p>
            )}
            {!mine && (
              <p className="mt-3 text-xs text-muted">
                {own
                  ? "You've recommended this too, so your own version is sent."
                  : `Goes out as your own recommendation. ${displayName(rec.author)}'s note, rating and photo aren't passed on.`}
              </p>
            )}
          </div>
          {own?.image_urls[0] && (
            <img src={own.image_urls[0]} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-soft object-cover" />
          )}
        </div>

        {others.length > 0 && (
          <div className="border-t border-line pt-5">
            <SendForm recId={rec.id} friends={others} recentIds={recentIds} askNote={!own} />
          </div>
        )}
      </div>

      {others.length === 0 && (
        <EmptyState
          emoji={recipients.length ? "🎉" : "👋"}
          title={
            recipients.length
              ? "All your friends already have this one"
              : friends.length
                ? "No other friends to send it to yet"
                : "Add a friend first"
          }
        >
          <p>Add more friends, and once they accept you can send it to them too.</p>
          <Link href="/friends" className="btn-primary mt-5">
            Add friends
          </Link>
        </EmptyState>
      )}
    </div>
  );
}
