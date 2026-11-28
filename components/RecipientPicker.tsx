"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import clsx from "clsx";
import type { Author } from "@/lib/types";
import { displayName } from "@/lib/format";
import { Avatar } from "./Avatar";

const QUICK_PICKS = 5;
const MAX_MATCHES = 8;

/** Lowercase without accents, so "jose" finds "José". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Name starts with the query first, then a later word does, then anywhere; -1 for no match. */
function rank(name: string, q: string) {
  const n = fold(name);
  if (n.startsWith(q)) return 0;
  if (n.split(/\s+/).some((w) => w.startsWith(q))) return 1;
  return n.includes(q) ? 2 : -1;
}

/**
 * Choose which friends a recommendation goes to: picked friends as removable chips, a type-to-search box,
 * and one-tap picks for the people you sent to most recently. Submits each pick as a `recipients` field.
 */
export function RecipientPicker({
  friends,
  recentIds,
  selected,
  onChange,
}: {
  friends: Author[];
  /** Most recent recipients first; anyone no longer a friend is ignored. */
  recentIds: string[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const byId = useMemo(() => new Map(friends.map((f) => [f.id, f])), [friends]);
  const recent = useMemo(
    () => [...new Set(recentIds)].flatMap((id) => byId.get(id) ?? []).slice(0, QUICK_PICKS),
    [recentIds, byId],
  );
  // Without any history yet, offer the first few friends instead.
  const quickLabel = recent.length ? "Recent" : "Friends";
  const quick = (recent.length ? recent : friends.slice(0, QUICK_PICKS)).filter((f) => !selected.has(f.id));
  const chosen = [...selected].flatMap((id) => byId.get(id) ?? []);

  const q = fold(query.trim());
  const matches = q
    ? friends
        .filter((f) => !selected.has(f.id))
        .map((f) => ({ f, r: rank(displayName(f), q) }))
        .filter((m) => m.r >= 0)
        .sort((a, b) => a.r - b.r || displayName(a.f).localeCompare(displayName(b.f)))
        .slice(0, MAX_MATCHES)
        .map((m) => m.f)
    : [];
  const showList = open && q.length > 0;
  const allPicked = friends.length > 0 && chosen.length === friends.length;

  const update = (fn: (next: Set<string>) => void) => {
    const next = new Set(selected);
    fn(next);
    onChange(next);
  };
  const add = (id: string, fromSearch = false) => {
    update((s) => s.add(id));
    if (fromSearch) {
      setQuery("");
      setActive(0);
      inputRef.current?.focus();
    }
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault(); // never submit the form from this box
      if (showList && matches[active]) add(matches[active].id, true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(matches.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Escape" && (query || open)) {
      e.preventDefault();
      if (open) setOpen(false);
      else setQuery("");
    }
  }

  return (
    <div className="space-y-2.5">
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="recipients" value={id} />
      ))}

      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Sending to">
          {chosen.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-2 rounded-full border border-accent bg-accent-soft py-1 pr-1 pl-1 text-sm"
            >
              <Avatar user={f} size="sm" />
              {displayName(f)}
              <button
                type="button"
                onClick={() => update((s) => s.delete(f.id))}
                aria-label={`Remove ${displayName(f)}`}
                className="rounded-full p-1 text-muted transition hover:bg-card hover:text-ink"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!allPicked && (
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Add a friend by name"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && matches[active] ? `${listId}-${matches[active].id}` : undefined}
            autoComplete="off"
            enterKeyHint="done"
            className="input pl-10"
            placeholder="Type a friend's name…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
          />
          {showList && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Matching friends"
              className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-xl border border-line bg-card py-1 shadow-lg"
            >
              {matches.length === 0 ? (
                <li className="px-3.5 py-2.5 text-sm text-muted">No friends match “{query.trim()}”</li>
              ) : (
                matches.map((f, i) => (
                  <li
                    key={f.id}
                    id={`${listId}-${f.id}`}
                    role="option"
                    aria-selected={i === active}
                    // mousedown, not click: keeps focus in the box so the list doesn't close first
                    onMouseDown={(e) => {
                      e.preventDefault();
                      add(f.id, true);
                    }}
                    onMouseEnter={() => setActive(i)}
                    className={clsx(
                      "flex cursor-pointer items-center gap-3 px-3.5 py-2 text-sm",
                      i === active && "bg-soft",
                    )}
                  >
                    <Avatar user={f} size="sm" />
                    <span className="truncate">{displayName(f)}</span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}

      {quick.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted">{quickLabel}</span>
          {quick.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => add(f.id)}
              aria-label={`Add ${displayName(f)}`}
              className="flex items-center gap-1.5 rounded-full border border-line bg-card py-0.5 pr-2.5 pl-0.5 text-sm transition hover:bg-soft"
            >
              <Avatar user={f} size="sm" />
              {displayName(f)}
              <Plus size={14} className="text-muted" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
