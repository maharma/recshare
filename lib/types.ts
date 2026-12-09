export const CATEGORIES = [
  { value: "movie", label: "Movie", emoji: "🎬" },
  { value: "show", label: "TV Show", emoji: "📺" },
  { value: "book", label: "Book", emoji: "📚" },
  { value: "place", label: "Place", emoji: "📍" },
  { value: "food", label: "Food", emoji: "🍜" },
  { value: "music", label: "Music", emoji: "🎵" },
  { value: "event", label: "Event", emoji: "🎫" },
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

/** Someone who has a recommendation: sent it by its author, or (`via_link`) opened its shared link themselves. */
export type Recipient = Author & { via_link: boolean };

export type Recommendation = {
  id: string;
  user_id: string;
  category: Category;
  title: string;
  description: string | null;
  link_url: string | null;
  /** Up to MAX_PHOTOS photo URLs, in order; the first is the cover. */
  image_urls: string[];
  location_text: string | null;
  rating: number | null;
  /** Listed on Explore, and anyone with the link can see it, even without an account. */
  is_public: boolean;
  created_at: string;
  /** When it was sent to you, which can be long after it was made. Only set on recommendations you received. */
  sent_at?: string;
  author: Author | null;
  likes: { count: number }[];
};

/** Select string used everywhere recommendations are listed (author + like count embedded). */
export const REC_SELECT =
  "id, user_id, category, title, description, link_url, image_urls, location_text, rating, is_public, created_at, author:profiles!recommendations_user_id_fkey(id, display_name, avatar_url), likes:recommendation_likes(count)";

export const PAGE_SIZE = 20;

/** Most photos a recommendation can have (the database checks it too). */
export const MAX_PHOTOS = 5;

export type AppNotification = {
  id: string;
  kind: "friend_request" | "friend_accepted" | "recommendation";
  read_at: string | null;
  created_at: string;
  actor: Author | null;
  friendship: { id: string; status: "pending" | "accepted" } | null;
  /** Null when the recommendation is no longer visible to you. */
  recommendation: { id: string; title: string; category: Category } | null;
};

/** Select string for notifications (who did it, plus the friendship / recommendation it's about). */
export const NOTIFICATION_SELECT =
  "id, kind, read_at, created_at, actor:profiles!notifications_actor_id_fkey(id, display_name, avatar_url), friendship:friendships(id, status), recommendation:recommendations(id, title, category)";

/** Normalise a phone number typed by a user into E.164 ("+15551234567"). */
export function toE164(countryCode: string, number: string) {
  const cc = countryCode.replace(/[^0-9]/g, "");
  let n = number.replace(/[^0-9]/g, "");
  if (n.startsWith("0")) n = n.replace(/^0+/, "");
  return `+${cc}${n}`;
}
