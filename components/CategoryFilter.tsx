import Link from "next/link";
import clsx from "clsx";
import { CATEGORIES } from "@/lib/types";

export function CategoryFilter({ active, basePath }: { active: string | null; basePath: string }) {
  const items = [{ value: null, label: "All", emoji: "" }, ...CATEGORIES];
  return (
    <nav aria-label="Filter by category" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {items.map((c) => {
        const on = active === c.value;
        return (
          <Link
            key={c.value ?? "all"}
            href={c.value ? `${basePath}?c=${c.value}` : basePath}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm transition",
              on ? "border-accent bg-accent text-accent-ink" : "border-line bg-card text-ink hover:bg-soft",
            )}
          >
            {c.emoji && <span className="mr-1">{c.emoji}</span>}
            {c.label}
          </Link>
        );
      })}
    </nav>
  );
}
