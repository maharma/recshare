"use client";

import { useEffect, useState } from "react";

type State<T> = { url: string | null; results: T[]; error?: string; loading: boolean };

const IDLE = { url: null, results: [], loading: false };
const FAILED = "Search is unavailable right now.";

/**
 * Suggestions from one of the /api/suggest routes, fetched once typing pauses. A newer query cancels the
 * previous one. Pass null to search for nothing.
 */
export function useSuggestions<T>(url: string | null, delayMs: number): State<T> {
  const [state, setState] = useState<State<T>>(IDLE);

  useEffect(() => {
    if (!url) {
      setState(IDLE);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: undefined }));
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        // A signed-out request is redirected to the login page, which isn't JSON.
        const json = res.headers.get("content-type")?.includes("application/json") ? await res.json() : null;
        if (ctrl.signal.aborted) return;
        if (res.ok && json) setState({ url, results: json.results as T[], loading: false });
        else setState({ url, results: [], error: json?.error ?? FAILED, loading: false });
      } catch {
        if (!ctrl.signal.aborted) setState({ url, results: [], error: FAILED, loading: false });
      }
    }, delayMs);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [url, delayMs]);

  return state;
}
