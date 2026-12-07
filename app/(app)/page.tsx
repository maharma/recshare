import { Suspense } from "react";
import Link from "next/link";
import clsx from "clsx";
import { getSession } from "@/lib/session";
import { asMarked, asReceived, likedIds, markedSelect, marksFor, receivedSelect } from "@/lib/queries";
import { isCategory, PAGE_SIZE, type Category, type Recommendation } from "@/lib/types";
import { CategoryFilter } from "@/components/CategoryFilter";
import { EmptyState } from "@/components/EmptyState";
import { FeedSkeleton } from "@/components/FeedSkeleton";
import { LinkPending } from "@/components/LinkPending";
import { RecCard } from "@/components/RecCard";

type FeedParams = { category: Category | null; watchView: boolean; page: number };

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; page?: string; v?: string }>;
}) {
  const sp = await searchParams;
  const category = isCategory(sp.c) ? sp.c : null;
  const watchView = sp.v === "watch";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { profile } = await getSession();
  const viewParams: Record<string, string> = watchView ? { v: "watch" } : {};

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Hi {profile.display_name?.split(" ")[0]} 👋</h1>
        <p className="text-sm text-muted">What your friends have recommended to you.</p>
      </div>

      <nav aria-label="Feed view" className="inline-flex rounded-full border border-line bg-card p-1 text-sm">
        {[
          { label: "All", on: !watchView, href: category ? `/?c=${category}` : "/" },
          { label: "🔖 Watch list", on: watchView, href: category ? `/?v=watch&c=${category}` : "/?v=watch" },
        ].map((t) => (
          <Link
            key={t.label}
            href={t.href}
            aria-current={t.on ? "page" : undefined}
            className={clsx(
              "inline-flex items-center rounded-full px-3 py-1 transition",
              t.on ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
            )}
          >
            {t.label}
            <LinkPending />
          </Link>
        ))}
      </nav>

      <CategoryFilter active={category} basePath="/" params={viewParams} />

      {/* A new key per view/category/page makes this boundary show the skeleton on every switch,
          instead of leaving the old list on screen until the new one is ready. */}
      <Suspense key={`${watchView}|${category}|${page}`} fallback={<FeedSkeleton />}>
        <FeedList category={category} watchView={watchView} page={page} />
      </Suspense>
    </div>
  );
}

async function FeedList({ category, watchView, page }: FeedParams) {
  const { supabase, user } = await getSession();

  const from = (page - 1) * PAGE_SIZE;
  const to = page * PAGE_SIZE; // one extra row tells us if there's another page
  let rows: Recommendation[];
  let error: { message: string } | null;
  if (watchView) {
    // Everything you added to your watch list, newest first, including public recommendations you opened from a
    // link that nobody sent you.
    let query = supabase
      .from("recommendation_marks")
      .select(markedSelect)
      .eq("user_id", user.id)
      .eq("kind", "watch")
      .order("created_at", { ascending: false })
      .range(from, to);
    if (category) query = query.eq("rec.category", category);
    const res = await query;
    ({ error } = res);
    rows = asMarked(res.data);
  } else {
    // What friends sent you, newest first by when it was sent: a friend can send you something they recommended to
    // others long ago. RLS hides what former friends sent you. Your own live on your profile (/me).
    // Embedded marks are RLS-limited to your own, so this drops the ones you ignored.
    let query = supabase
      .from("recommendation_recipients")
      .select(receivedSelect("ignored:recommendation_marks(kind)"))
      .eq("rec.ignored.kind", "ignore")
      .is("rec.ignored", null)
      .eq("recipient_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to);
    if (category) query = query.eq("rec.category", category);
    const res = await query;
    ({ error } = res);
    rows = asReceived(res.data);
  }

  const hasMore = rows.length > PAGE_SIZE;
  const recs = rows.slice(0, PAGE_SIZE);
  const recIds = recs.map((r) => r.id);
  const [liked, marks] = await Promise.all([likedIds(supabase, user.id, recIds), marksFor(supabase, user.id, recIds)]);

  const pageHref = (p: number) => {
    const q = new URLSearchParams(watchView ? { v: "watch" } : {});
    if (category) q.set("c", category);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/?${s}` : "/";
  };

  if (error) return <p className="text-sm text-danger">Couldn&apos;t load the feed: {error.message}</p>;

  return (
    <div className="space-y-4">
      {recs.length === 0 ? (
        watchView ? (
          <EmptyState emoji="🔖" title="Your watch list is empty">
            Tap <span className="font-medium">Watch list</span> on any recommendation to save it here for later.{" "}
            <Link href="/" className="font-medium text-accent">
              Back to feed
            </Link>
          </EmptyState>
        ) : category || page > 1 ? (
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
              <RecCard rec={rec} liked={liked.has(rec.id)} mark={marks.get(rec.id) ?? null} />
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="flex justify-between pt-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="btn-ghost">
              ← Newer
              <LinkPending />
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={pageHref(page + 1)} className="btn-ghost">
              Older →
              <LinkPending />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
