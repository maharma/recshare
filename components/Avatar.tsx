import clsx from "clsx";
import type { Author } from "@/lib/types";

const SIZES = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-20 w-20 text-2xl" } as const;

export function Avatar({
  user,
  size = "md",
}: {
  user: Pick<Author, "display_name" | "avatar_url"> | null;
  size?: keyof typeof SIZES;
}) {
  const initial = (user?.display_name?.trim()[0] ?? "?").toUpperCase();
  return user?.avatar_url ? (
    <img src={user.avatar_url} alt="" className={clsx(SIZES[size], "shrink-0 rounded-full bg-soft object-cover")} />
  ) : (
    <span
      aria-hidden
      className={clsx(
        SIZES[size],
        "flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent",
      )}
    >
      {initial}
    </span>
  );
}
