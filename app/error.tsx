"use client";

import { useEffect } from "react";

/**
 * Shown when a page fails to render (a server hiccup on a cold start, or a script that failed to load after a new
 * release). Without it the app is left on a blank screen with no way out but closing it.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // A script from an older release that no longer exists: only a full reload fetches the new ones.
  const retry = () =>
    /chunk|loading .*failed|dynamically imported module/i.test(error.message) ? location.reload() : reset();

  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-3xl shadow-lg shadow-accent/30">
        ⭐
      </span>
      <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
      <p className="text-muted">Tipster couldn&apos;t load this page. Please try again.</p>
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn-primary" onClick={retry}>
          Try again
        </button>
        <button type="button" className="btn-ghost" onClick={() => location.assign("/")}>
          Home
        </button>
      </div>
    </div>
  );
}
