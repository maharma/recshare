"use client";

import { useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import clsx from "clsx";
import { toggleLike } from "@/lib/actions";

export function LikeButton({ id, liked, count }: { id: string; liked: boolean; count: number }) {
  const [, startTransition] = useTransition();
  const [state, setState] = useOptimistic({ liked, count });

  function onClick() {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("liked", String(state.liked));
    startTransition(async () => {
      setState({ liked: !state.liked, count: state.count + (state.liked ? -1 : 1) });
      await toggleLike(fd);
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Unlike" : "Like"}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm transition",
        state.liked ? "text-accent" : "text-muted hover:text-ink",
      )}
    >
      <Heart size={18} className={clsx(state.liked && "fill-current")} />
      {state.count > 0 && <span className="tabular-nums">{state.count}</span>}
    </button>
  );
}
