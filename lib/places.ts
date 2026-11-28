export type PlaceSuggestion = { placeId: string; name: string; detail: string };

/** Google place IDs are opaque; this only rejects things that clearly aren't one (matches the DB check). */
export function isPlaceId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{10,255}$/.test(value);
}

/** Categories that can be pinned to a place on Google Maps. */
export const isPlaceCategory = (category: string) => category === "place" || category === "food";

/** Google Maps link: the exact place when pinned, otherwise a search for what the author typed. */
export function mapsUrl(title: string, location: string | null, placeId: string | null) {
  const params = new URLSearchParams({ api: "1", query: [title, location].filter(Boolean).join(", ") });
  if (placeId) params.set("query_place_id", placeId);
  return `https://www.google.com/maps/search/?${params}`;
}
