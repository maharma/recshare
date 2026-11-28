"use client";

import { useId, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import clsx from "clsx";
import { bookTitle, coverUrl, queryWords, type BookSuggestion } from "@/lib/books";
import { useSuggestions } from "./useSuggestions";

/** The title box. For books it suggests matches from Open Library as you type; anything else can be typed freely. */
export function TitleInput({
  suggestBooks,
  value,
  onChange,
  onPickBook,
  placeholder,
}: {
  suggestBooks: boolean;
  value: string;
  onChange: (value: string) => void;
  onPickBook: (book: BookSuggestion) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();

  // `open` only becomes true by typing, so picking a match or loading the edit form doesn't search.
  const q = value.trim();
  const url =
    suggestBooks && open && queryWords(q).join("").length >= 3
      ? `/api/suggest/books?q=${encodeURIComponent(q.toLowerCase())}`
      : null;
  const { results, error, loading, url: shownFor } = useSuggestions<BookSuggestion>(url, 350);
  const searched = url !== null && shownFor === url && !loading;
  const showList = url !== null && (results.length > 0 || searched);

  function pick(b: BookSuggestion) {
    onChange(bookTitle(b));
    onPickBook(b);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault(); // pick the book rather than submit the form
      pick(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  const combobox = suggestBooks
    ? ({
        role: "combobox",
        "aria-expanded": showList,
        "aria-controls": listId,
        "aria-autocomplete": "list",
        "aria-activedescendant": showList && results[active] ? `${listId}-${results[active].key}` : undefined,
        autoComplete: "off",
      } as const)
    : {};

  return (
    <div className="relative">
      <input
        id="title"
        name="title"
        className={clsx("input", suggestBooks && "pr-10")}
        required
        maxLength={120}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        {...combobox}
      />
      {suggestBooks && loading && (
        <Loader2
          size={16}
          aria-label="Searching"
          className="absolute top-1/2 right-3.5 -translate-y-1/2 animate-spin text-muted"
        />
      )}

      {showList && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-line bg-card shadow-lg">
          <ul id={listId} role="listbox" aria-label="Matching books" className="max-h-80 overflow-y-auto py-1">
            {results.map((b, i) => (
              <li
                key={b.key}
                id={`${listId}-${b.key}`}
                role="option"
                aria-selected={i === active}
                // mousedown, not click: keeps focus in the box so the list doesn't close first
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(b);
                }}
                onMouseEnter={() => setActive(i)}
                className={clsx("flex cursor-pointer items-center gap-3 px-3.5 py-2 text-sm", i === active && "bg-soft")}
              >
                {b.coverId ? (
                  <img src={coverUrl(b.coverId, "S")} alt="" className="h-12 w-8 shrink-0 rounded bg-soft object-cover" />
                ) : (
                  <span className="flex h-12 w-8 shrink-0 items-center justify-center rounded bg-soft text-muted">
                    <BookOpen size={14} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-medium">{b.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {[b.author, b.year].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </li>
            ))}
            {results.length === 0 && (
              <li role="presentation" className="px-3.5 py-2.5 text-sm text-muted">
                {error ?? "No matching books. You can still type any title."}
              </li>
            )}
          </ul>
          {results.length > 0 && (
            <p className="border-t border-line px-3.5 py-1.5 text-xs text-muted">Books from Open Library</p>
          )}
        </div>
      )}
    </div>
  );
}
