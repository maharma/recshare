import Link from "next/link";
import { getSession } from "@/lib/session";
import { asRecs, likedIds } from "@/lib/queries";
import { isCategory, PAGE_SIZE, REC_SELECT } from "@/lib/types";
import { CategoryFilter } from "@/components/CategoryFilter";
import { EmptyState } from "@/components/EmptyState";
import { RecCard } from "@/components/RecCard";

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ c?: string; page?: string }> }) {
  const sp = await searchParams;
  const category = isCategory(sp.c) ? sp.c : null;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { supabase, user, profile } = await getSession();

  // RLS limits this to your own recommendations and those friends sent to you; the feed shows only the latter.
  // Your own live on your profile (/me).
  let query = supabase
    .from("recommendations")
    .select(REC_SELECT)
    .neq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE); // one extra row tells us if there's another page
  if (category) query = query.eq("category", category);
  const { data, error } = await query;

  const rows = asRecs(data);
  const hasMore = rows.length > PAGE_SIZE;
  const recs = rows.slice(0, PAGE_SIZE);
  const liked = await likedIds(supabase, user.id, recs.map((r) => r.id));

  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    if (category) q.set("c", category);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Hi {profile.display_name?.split(" ")[0]} 👋</h1>
        <p className="text-sm text-muted">What your friends have recommended to you.</p>
      </div>

      <CategoryFilter active={category} basePath="/" />

      {error && <p className="text-sm text-danger">Couldn&apos;t load the feed: {error.message}</p>}

      {!error && recs.length === 0 ? (
        category || page > 1 ? (
          <EmptyState emoji="🔍" title="Nothing here yet">
            No recommendations in this category.{" "}
            <Link href="/" className="font-medium text-accent">
              See everything
            </Link>
          </EmptyState>
        ) : (
          <EmptyState emoji="🌱" title="Nothing sent to you yet">
            <p>When friends recommend something to you, it shows up here. Your own picks are on your profile.</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link href="/new" className="btn-primary">
                Recommend something
              </Link>
              <Link href="/friends" className="btn-ghost">
                Find friends
              </Link>
            </div>
          </EmptyState>
        )
      ) : (
        <ul className="space-y-3">
          {recs.map((rec) => (
            <li key={rec.id}>
              <RecCard rec={rec} liked={liked.has(rec.id)} />
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="flex justify-between pt-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="btn-ghost">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={pageHref(page + 1)} className="btn-ghost">
              Older →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
