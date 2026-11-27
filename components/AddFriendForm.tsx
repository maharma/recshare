"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, UserPlus, X } from "lucide-react";
import { searchPeople, sendFriendRequest, type PersonResult } from "@/lib/actions";
import { displayName } from "@/lib/format";
import { Avatar } from "./Avatar";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

const RELATION_LABEL = { friends: "Friends", outgoing: "Requested", incoming: "Asked you" } as const;

export function AddFriendForm() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonResult[]>([]);
  const [searched, setSearched] = useState("");
  const [searchError, setSearchError] = useState<string>();
  const [searching, startSearch] = useTransition();
  const [selected, setSelected] = useState<PersonResult | null>(null);
  const [state, action] = useActionState(sendFriendRequest, undefined);
  const latest = useRef("");

  // Debounced search as the user types.
  useEffect(() => {
    const q = query.trim();
    latest.current = q;
    if (q.length < 2) {
      setResults([]);
      setSearched("");
      setSearchError(undefined);
      return;
    }
    const t = setTimeout(() => {
      startSearch(async () => {
        const res = await searchPeople(q);
        if (latest.current !== q) return; // a newer query is in flight
        setResults(res.results);
        setSearchError(res.error);
        setSearched(q);
      });
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // After a successful request, clear the search so the next one starts fresh.
  useEffect(() => {
    if (state?.message) {
      setSelected(null);
      setQuery("");
    }
  }, [state]);

  if (selected) {
    const name = displayName(selected);
    const incoming = selected.relation === "incoming";
    return (
      <div className="space-y-3">
        <p className="label">{incoming ? "Accept friend request?" : "Send a friend request?"}</p>
        <div className="flex items-center gap-3 rounded-xl bg-soft p-3">
          <Avatar user={selected} />
          <p className="min-w-0 flex-1 break-words font-medium">{name}</p>
        </div>
        <p className="text-sm text-muted">
          {incoming
            ? `${name} already asked to be your friend. Add them back?`
            : `${name} will get a request and can see your recommendations once they accept.`}
        </p>
        <form action={action} className="flex gap-2">
          <input type="hidden" name="user_id" value={selected.id} />
          <SubmitButton pendingText="Adding…">
            <UserPlus size={16} />
            {incoming ? "Accept" : "Add friend"}
          </SubmitButton>
          <button type="button" className="btn-ghost" onClick={() => setSelected(null)}>
            Cancel
          </button>
        </form>
        <FormMessage state={state?.error ? state : undefined} />
      </div>
    );
  }

  const q = query.trim();
  const showEmpty = !searching && searched === q && q.length >= 2 && results.length === 0 && !searchError;

  return (
    <div className="space-y-3">
      <label htmlFor="friend-search" className="label">
        Find friends by name or full email address
      </label>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          id="friend-search"
          type="search"
          className="input pl-9 pr-9"
          autoComplete="off"
          placeholder="e.g. Priya Sharma or priya@example.com"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {searching ? (
          <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted" />
        ) : (
          q && (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
              onClick={() => setQuery("")}
            >
              <X size={16} />
            </button>
          )
        )}
      </div>

      {results.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {results.map((p) => {
            const done = p.relation === "friends" || p.relation === "outgoing";
            return (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => setSelected(p)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-soft disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <Avatar user={p} size="sm" />
                  <span className="min-w-0 flex-1 break-words font-medium">{displayName(p)}</span>
                  {p.relation ? (
                    <span className="shrink-0 text-xs text-muted">{RELATION_LABEL[p.relation]}</span>
                  ) : (
                    <UserPlus size={16} className="shrink-0 text-muted" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {showEmpty && (
        <p className="text-sm text-muted">
          No one found. Names match partially; emails must be typed in full. Not on RecShare yet? Invite them below!
        </p>
      )}
      {searchError && (
        <p role="alert" className="text-sm text-danger">
          {searchError}
        </p>
      )}
      {state?.message && (
        <p role="status" className="text-sm text-ink">
          {state.message}
        </p>
      )}
    </div>
  );
}
