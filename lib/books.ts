import { fold } from "@/lib/text";

export type BookSuggestion = {
  /** Open Library work key, e.g. "OL21745884W". */
  key: string;
  title: string;
  author: string | null;
  year: number | null;
  coverId: number | null;
};

export type OpenLibraryDoc = {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
};

/** Words of a query, without accents or punctuation (which Open Library's search syntax would interpret). */
export function queryWords(q: string): string[] {
  return fold(q).replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Open Library search URL. The last word gets a wildcard because it's usually still being typed. */
export function bookSearchUrl(words: string[]) {
  const params = new URLSearchParams({
    q: `${words.join(" ")}*`,
    fields: "key,title,author_name,first_publish_year,cover_i",
    limit: "20",
  });
  return `https://openlibrary.org/search.json?${params}`;
}

/** Keeps results that really contain every typed word, with titles starting with the query first. */
export function rankBooks(docs: OpenLibraryDoc[], words: string[], limit = 6): BookSuggestion[] {
  const typed = words.join(" ");
  return docs
    .flatMap((d) => {
      const key = d.key?.replace(/^\/works\//, "") ?? "";
      if (!d.title || !/^OL\d+W$/.test(key)) return [];
      const title = queryWords(d.title);
      const all = [...title, ...(d.author_name ?? []).flatMap(queryWords)];
      if (!words.every((w) => all.some((x) => x.startsWith(w)))) return [];
      const book: BookSuggestion = {
        key,
        title: d.title,
        author: d.author_name?.[0] ?? null,
        year: d.first_publish_year ?? null,
        coverId: d.cover_i && d.cover_i > 0 ? d.cover_i : null,
      };
      return [{ rank: title.join(" ").startsWith(typed) ? 0 : 1, book }];
    })
    .sort((a, b) => a.rank - b.rank) // stable: keeps Open Library's order within a rank
    .slice(0, limit)
    .map((r) => r.book);
}

export const bookUrl = (key: string) => `https://openlibrary.org/works/${key}`;

export const coverUrl = (coverId: number | string, size: "S" | "M" | "L" = "L") =>
  `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;

export const isCoverUrl = (url: string | null | undefined) => !!url?.startsWith("https://covers.openlibrary.org/");
export const isBookUrl = (url: string) => url.startsWith("https://openlibrary.org/works/");

/** "Project Hail Mary by Andy Weir", within the 120-character title limit. */
export function bookTitle(b: BookSuggestion) {
  const full = b.author ? `${b.title} by ${b.author}` : b.title;
  return full.length <= 120 ? full : b.title.slice(0, 120);
}
