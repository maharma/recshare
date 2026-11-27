import { Loader2 } from "lucide-react";

/** Shown instantly while any signed-in page (feed, /new, friends, profiles…) loads on the server. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Loader2 size={16} className="animate-spin text-accent" />
        Loading…
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card animate-pulse p-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-soft" />
            <div className="h-3 w-32 rounded bg-soft" />
          </div>
          <div className="mt-4 h-4 w-3/4 rounded bg-soft" />
          <div className="mt-2 h-3 w-1/2 rounded bg-soft" />
        </div>
      ))}
    </div>
  );
}
