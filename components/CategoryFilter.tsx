import Link from "next/link";
import clsx from "clsx";
import { CATEGORIES } from "@/lib/types";
import { LinkPending } from "./LinkPending";

export function CategoryFilter({
  active,
  basePath,
  params,
}: {
  active: string | null;
  basePath: string;
  /** Other query params to keep on every link (e.g. the feed's watch-list view). */
  params?: Record<string, string>;
}) {
  const href = (c: string | null) => {
    const q = new URLSearchParams(params);
    if (c) q.set("c", c);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const items = [{ value: null, label: "All", emoji: "" }, ...CATEGORIES];
  return (
    <nav aria-label="Filter by category" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {items.map((c) => {
        const on = active === c.value;
        return (
          <Link
            key={c.value ?? "all"}
            href={href(c.value)}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm transition",
              on ? "border-accent bg-accent text-accent-ink" : "border-line bg-card text-ink hover:bg-soft",
            )}
          >
            {c.emoji && <span className="mr-1">{c.emoji}</span>}
            {c.label}
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}
