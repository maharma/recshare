"use client";

import { useState } from "react";
import { ExternalLink, Loader2, MapPin, Search, X } from "lucide-react";
import { mapsUrl, type PlaceSuggestion } from "@/lib/places";
import { useSuggestions } from "./useSuggestions";

/** A pinned place. The label is shown only while the form is open; just the ID is saved. */
export type Pin = { placeId: string; label?: string };

/** Attribution Google requires next to its place data when there is no map. */
function GoogleMapsCredit() {
  return (
    <span
      translate="no"
      className="whitespace-nowrap text-[#5e5e5e] dark:text-white"
      style={{ fontFamily: "Roboto, Arial, sans-serif", fontSize: 12, fontWeight: 400, letterSpacing: "normal" }}
    >
      Google Maps
    </span>
  );
}

/**
 * Pins a recommendation to an exact place on Google Maps, found from the title and location being typed.
 * Choosing a match never changes what was typed: only its place ID is submitted (as `place_id`).
 */
export function PlacePin({
  title,
  location,
  initialQuery,
  canSearch,
  pin,
  onChange,
}: {
  title: string;
  location: string;
  /** The saved title and location when editing; nothing is searched until they change or it's asked for. */
  initialQuery: string;
  /** False when the server has no Google key: an existing pin can still be checked or removed. */
  canSearch: boolean;
  pin: Pin | null;
  onChange: (pin: Pin | null) => void;
}) {
  const [asked, setAsked] = useState(false);
  const query = placeQuery(title, location);
  const ready = canSearch && title.trim().length >= 3;
  const searching = !pin && ready && (asked || query !== initialQuery);
  const url = searching ? `/api/suggest/places?q=${encodeURIComponent(query)}` : null;
  const { results, error, loading, url: shownFor } = useSuggestions<PlaceSuggestion>(url, 700);

  if (pin) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-accent bg-accent-soft p-3 text-sm">
        <input type="hidden" name="place_id" value={pin.placeId} />
        <MapPin size={18} className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{pin.label ?? "Pinned to an exact place"}</p>
          <p className="flex flex-wrap items-center gap-x-3 text-xs">
            <a
              href={mapsUrl(title, location, pin.placeId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-muted hover:text-ink"
            >
              Check it <ExternalLink size={12} />
            </a>
            <GoogleMapsCredit />
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remove pinned place"
          className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-card hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  if (!ready) return null;
  if (!searching) {
    return (
      <button type="button" onClick={() => setAsked(true)} className="btn-ghost py-2">
        <Search size={16} /> Pin the exact place
      </button>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <p className="flex items-center justify-between gap-3 border-b border-line bg-soft px-3 py-2 text-xs">
        <span className="font-medium">
          Is it one of these? <span className="font-normal text-muted">(optional)</span>
        </span>
        {loading ? <Loader2 size={14} aria-label="Searching" className="animate-spin text-muted" /> : <GoogleMapsCredit />}
      </p>
      {results.length > 0 ? (
        <ul className="divide-y divide-line" aria-label="Matching places">
          {results.map((p) => (
            <li key={p.placeId}>
              <button
                type="button"
                onClick={() => onChange({ placeId: p.placeId, label: [p.name, p.detail].filter(Boolean).join(", ") })}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-soft"
              >
                <MapPin size={16} className="shrink-0 text-muted" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  {p.detail && <span className="block truncate text-xs text-muted">{p.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3 py-2.5 text-sm text-muted">
          {error ?? (shownFor && !loading ? "No matches. Adding the area or city can help." : "Looking for matches…")}
        </p>
      )}
    </div>
  );
}

export function placeQuery(title: string, location: string) {
  return [title.trim(), location.trim()].filter(Boolean).join(", ");
}
