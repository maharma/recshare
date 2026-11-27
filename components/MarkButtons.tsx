"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Bookmark, EyeOff, RotateCcw } from "lucide-react";
import clsx from "clsx";
import { setMark } from "@/lib/actions";

export type Mark = "watch" | "ignore" | null;

/** Watch-list toggle and Ignore button for a recommendation someone sent you. */
export function MarkButtons({ id, mark }: { id: string; mark: Mark }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useOptimistic<Mark>(mark);
  const [error, setError] = useState<string>();

  function set(next: Mark) {
    setError(undefined);
    startTransition(async () => {
      setState(next);
      const res = await setMark(id, next ?? "");
      if (res.error) setError(res.error);
    });
  }

  const errorNote = error && (
    <span role="alert" className="text-xs text-danger">
      {error}
    </span>
  );

  const pill =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm transition disabled:opacity-60";

  if (state === "ignore") {
    return (
      <>
        <button
          type="button"
          disabled={pending}
          onClick={() => set(null)}
          className={clsx(pill, "text-muted hover:text-ink")}
        >
          <RotateCcw size={16} />
          <span>{pending ? "Ignored" : "Restore"}</span>
        </button>
        {errorNote}
      </>
    );
  }

  const watching = state === "watch";
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => set(watching ? null : "watch")}
        aria-pressed={watching}
        aria-label={watching ? "Remove from watch list" : "Add to watch list"}
        title={watching ? "Remove from watch list" : "Add to watch list"}
        className={clsx(
          pill,
          watching ? "text-accent" : "text-muted hover:text-ink",
        )}
      >
        <Bookmark size={18} className={clsx(watching && "fill-current")} />
        <span className="hidden sm:inline">
          {watching ? "On watch list" : "Watch list"}
        </span>
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => set("ignore")}
        aria-label="Ignore this recommendation"
        title="Ignore: hide it from your feed"
        className={clsx(pill, "text-muted hover:text-ink")}
      >
        <EyeOff size={18} />
        <span className="hidden sm:inline">Ignore</span>
      </button>
      {errorNote}
    </>
  );
}
