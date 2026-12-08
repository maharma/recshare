import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { getSession } from "@/lib/session";
import { likedIds, marksFor } from "@/lib/queries";
import { isCategory, PAGE_SIZE, REC_SELECT, type Category, type Recommendation } from "@/lib/types";
import { CategoryFilter } from "@/components/CategoryFilter";
import { EmptyState } from "@/components/EmptyState";
import { FeedSkeleton } from "@/components/FeedSkeleton";
import { LinkPending } from "@/components/LinkPending";
import { RecCard } from "@/components/RecCard";

export const metadata: Metadata = { title: "Explore · Tipster" };

const SORTS = [
  { value: "latest", label: "Latest" },
  { value: "stars", label: "⭐ Top rated" },
  { value: "views", label: "👀 Most viewed" },
] as const;

type Sort = (typeof SORTS)[number]["value"];
type ExploreParams = { sort: Sort; category: Category | null; page: number };
type ExploreRec = Recommendation & { view_count: number };

/** Link to Explore with the given order, category and page; defaults are left out of the URL. */
function exploreHref({ sort, category, page }: ExploreParams) {
  const q = new URLSearchParams();
  if (sort !== "latest") q.set("sort", sort);
  if (category) q.set("c", category);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/explore?${s}` : "/explore";
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; c?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const sort = SORTS.find((s) => s.value === sp.sort)?.value ?? "latest";
  const category = isCategory(sp.c) ? sp.c : null;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Explore</h1>
        <p className="text-sm text-muted">Public recommendations from everyone on Tipster.</p>
      </div>

      <nav aria-label="Sort by" className="inline-flex rounded-full border border-line bg-card p-1 text-sm">
        {SORTS.map((s) => (
          <Link
            key={s.value}
            href={exploreHref({ sort: s.value, category, page: 1 })}
            aria-current={s.value === sort ? "page" : undefined}
            className={clsx(
              "inline-flex items-center rounded-full px-3 py-1 whitespace-nowrap transition",
              s.value === sort ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
            )}
          >
            {s.label}
            <LinkPending />
          </Link>
        ))}
      </nav>

      <CategoryFilter active={category} basePath="/explore" params={sort === "latest" ? {} : { sort }} />

      {/* A new key per order/category/page shows the skeleton on every switch instead of the old list. */}
      <Suspense key={`${sort}|${category}|${page}`} fallback={<FeedSkeleton />}>
        <ExploreList sort={sort} category={category} page={page} />
      </Suspense>
    </div>
  );
}

async function ExploreList({ sort, category, page }: ExploreParams) {
  const { supabase, user } = await getSession();

  // Every public recommendation, yours included. Embedded marks are RLS-limited to your own, so this drops the ones
  // you ignored.
  let query = supabase
    .from("recommendations")
    .select(`${REC_SELECT}, view_count, ignored:recommendation_marks(kind)`)
    .eq("is_public", true)
    .eq("ignored.kind", "ignore")
    .is("ignored", null);
  if (category) query = query.eq("category", category);
  // Unrated ones come after every rated one; ties go to the newest.
  if (sort === "stars") query = query.order("rating", { ascending: false, nullsFirst: false });
  if (sort === "views") query = query.order("view_count", { ascending: false });
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE); // one extra row tells us if there's another page

  if (error) return <p className="text-sm text-danger">Couldn&apos;t load recommendations: {error.message}</p>;

  const rows = (data ?? []) as unknown as ExploreRec[];
  const hasMore = rows.length > PAGE_SIZE;
  const recs = rows.slice(0, PAGE_SIZE);
  const recIds = recs.map((r) => r.id);
  const [liked, marks] = await Promise.all([likedIds(supabase, user.id, recIds), marksFor(supabase, user.id, recIds)]);
  const href = (p: number) => exploreHref({ sort, category, page: p });

  return (
    <div className="space-y-4">
      {recs.length === 0 ? (
        category || page > 1 ? (
          <EmptyState emoji="🔍" title="Nothing here yet">
            No public recommendations in this category.{" "}
            <Link href={exploreHref({ sort, category: null, page: 1 })} className="font-medium text-accent">
              See everything
            </Link>
          </EmptyState>
        ) : (
          <EmptyState emoji="🌱" title="No public recommendations yet">
            <p>Public recommendations from everyone on Tipster show up here.</p>
            <div className="mt-5 flex justify-center">
              <Link href="/new" className="btn-primary">
                Recommend something
              </Link>
            </div>
          </EmptyState>
        )
      ) : (
        <ul className="space-y-3">
          {recs.map((rec) => (
            <li key={rec.id}>
              <RecCard
                rec={rec}
                liked={liked.has(rec.id)}
                // Watch list and ignore are for other people's recommendations.
                mark={rec.user_id === user.id ? undefined : (marks.get(rec.id) ?? null)}
                views={rec.view_count}
                href={`/r/${rec.id}?from=explore`}
              />
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="flex justify-between pt-2">
          {page > 1 ? (
            <Link href={href(page - 1)} className="btn-ghost">
              ← Previous
              <LinkPending />
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={href(page + 1)} className="btn-ghost">
              Next →
              <LinkPending />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
