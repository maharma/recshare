import { bookSearchUrl, queryWords, rankBooks, type OpenLibraryDoc } from "@/lib/books";
import { suggestGuard, unavailable } from "@/lib/suggest";

/** Book suggestions from Open Library: GET /api/suggest/books?q=project+hail */
export async function GET(req: Request) {
  const denied = await suggestGuard();
  if (denied) return denied;

  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100);
  const words = queryWords(q);
  if (words.join("").length < 3) return Response.json({ results: [] });

  // Open Library allows 1 request a second, or 3 when the app identifies itself with a name and contact.
  const userAgent = process.env.OPENLIBRARY_USER_AGENT?.trim();
  try {
    const res = await fetch(bookSearchUrl(words), {
      headers: userAgent ? { "User-Agent": userAgent } : undefined,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 86_400 }, // same search by anyone within a day is answered from cache
    });
    if (!res.ok) return unavailable();
    const body = (await res.json()) as { docs?: OpenLibraryDoc[] };
    return Response.json({ results: rankBooks(body.docs ?? [], words) });
  } catch {
    return unavailable();
  }
}
