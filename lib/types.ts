export const CATEGORIES = [
  { value: "movie", label: "Movie", emoji: "🎬" },
  { value: "show", label: "TV Show", emoji: "📺" },
  { value: "book", label: "Book", emoji: "📚" },
  { value: "place", label: "Place", emoji: "📍" },
  { value: "food", label: "Food", emoji: "🍜" },
  { value: "music", label: "Music", emoji: "🎵" },
  { value: "other", label: "Other", emoji: "✨" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];

export function categoryMeta(value: string) {
  return CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && CATEGORIES.some((c) => c.value === value);
}

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
};

export type Author = Pick<Profile, "id" | "display_name" | "avatar_url">;

export type Recommendation = {
  id: string;
  user_id: string;
  category: Category;
  title: string;
  description: string | null;
  link_url: string | null;
  image_url: string | null;
  location_text: string | null;
  rating: number | null;
  created_at: string;
  author: Author | null;
  likes: { count: number }[];
};

/** Select string used everywhere recommendations are listed (author + like count embedded). */
export const REC_SELECT =
  "id, user_id, category, title, description, link_url, image_url, location_text, rating, created_at, author:profiles!recommendations_user_id_fkey(id, display_name, avatar_url), likes:recommendation_likes(count)";

export const PAGE_SIZE = 20;

/** Normalise a phone number typed by a user into E.164 ("+15551234567"). */
export function toE164(countryCode: string, number: string) {
  const cc = countryCode.replace(/[^0-9]/g, "");
  let n = number.replace(/[^0-9]/g, "");
  if (n.startsWith("0")) n = n.replace(/^0+/, "");
  return `+${cc}${n}`;
}
