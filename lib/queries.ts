import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { REC_SELECT, type Author, type Category, type Recipient, type Recommendation } from "@/lib/types";

/** IDs (of the given recommendations) that the user has liked. */
export async function likedIds(supabase: SupabaseClient, userId: string, recIds: string[]) {
  if (!recIds.length) return new Set<string>();
  const { data } = await supabase
    .from("recommendation_likes")
    .select("recommendation_id")
    .eq("user_id", userId)
    .in("recommendation_id", recIds);
  return new Set((data ?? []).map((r) => r.recommendation_id as string));
}

export type FriendshipRow = {
  id: string;
  status: "pending" | "accepted";
  requester_id: string;
  addressee_id: string;
  created_at: string;
  requester: Author;
  addressee: Author;
};

export const FRIENDSHIP_SELECT =
  "id, status, requester_id, addressee_id, created_at, requester:profiles!friendships_requester_id_fkey(id, display_name, avatar_url), addressee:profiles!friendships_addressee_id_fkey(id, display_name, avatar_url)";

/** The user's accepted friends, sorted by name. */
export async function listFriends(supabase: SupabaseClient, userId: string): Promise<Author[]> {
  const { data } = await supabase.from("friendships").select(FRIENDSHIP_SELECT).eq("status", "accepted");
  const rows = (data ?? []) as unknown as FriendshipRow[];
  return rows
    .map((f) => (f.requester_id === userId ? f.addressee : f.requester))
    .filter(Boolean)
    .sort((a, b) => (a.display_name ?? "").localeCompare(b.display_name ?? ""));
}

type RecipientRow = { recommendation_id: string; via_link: boolean; recipient: Author | null };
const RECIPIENT_SELECT =
  "recommendation_id, via_link, recipient:profiles!recommendation_recipients_recipient_id_fkey(id, display_name, avatar_url)";

/** Who has a recommendation: friends it was sent to, and people who opened its link (only the author sees all). */
export async function listRecipients(supabase: SupabaseClient, recId: string): Promise<Recipient[]> {
  const { data } = await supabase.from("recommendation_recipients").select(RECIPIENT_SELECT).eq("recommendation_id", recId);
  return ((data ?? []) as unknown as RecipientRow[]).flatMap((r) =>
    r.recipient ? [{ ...r.recipient, via_link: r.via_link }] : [],
  );
}

/**
 * People the user most recently sent recommendations to, newest first, without repeats.
 * Returns a few extra so callers can drop anyone who is no longer a friend and still have enough.
 */
export async function recentRecipientIds(supabase: SupabaseClient, userId: string, limit = 20) {
  const { data } = await supabase
    .from("recommendation_recipients")
    .select("recipient_id, rec:recommendations!inner(user_id)")
    .eq("rec.user_id", userId)
    .eq("via_link", false)
    .order("created_at", { ascending: false })
    .limit(200);
  const ids: string[] = [];
  for (const row of (data ?? []) as { recipient_id: string }[]) {
    if (!ids.includes(row.recipient_id)) ids.push(row.recipient_id);
    if (ids.length === limit) break;
  }
  return ids;
}

/** Recipients for several of the author's recommendations at once, keyed by recommendation id. */
export async function recipientsByRec(supabase: SupabaseClient, recIds: string[]) {
  const map = new Map<string, Recipient[]>();
  if (!recIds.length) return map;
  const { data } = await supabase.from("recommendation_recipients").select(RECIPIENT_SELECT).in("recommendation_id", recIds);
  for (const row of (data ?? []) as unknown as RecipientRow[]) {
    if (!row.recipient) continue;
    const person = { ...row.recipient, via_link: row.via_link };
    map.set(row.recommendation_id, [...(map.get(row.recommendation_id) ?? []), person]);
  }
  return map;
}

export function asRecs(data: unknown) {
  return (data ?? []) as Recommendation[];
}

/**
 * Select string for `recommendation_recipients`, to list recommendations by when they were sent to you (read the rows
 * with `asReceived`). Filter on `recipient_id`: authors can also see the rows of their own recommendations.
 */
export const receivedSelect = (...extra: string[]) =>
  `created_at, rec:recommendations!inner(${[REC_SELECT, ...extra].join(", ")})`;

export function asReceived(data: unknown): Recommendation[] {
  return ((data ?? []) as { created_at: string; rec: Recommendation | null }[]).flatMap((r) =>
    r.rec ? [{ ...r.rec, sent_at: r.created_at }] : [],
  );
}

/**
 * Select string for `recommendation_marks`, to list recommendations by when you marked them (read the rows with
 * `asMarked`). Filter on `user_id` and `kind`. Unlike `receivedSelect`, this includes public recommendations you
 * opened from a link without anyone sending them to you.
 */
export const markedSelect = `created_at, rec:recommendations!inner(${REC_SELECT})`;

export function asMarked(data: unknown): Recommendation[] {
  return ((data ?? []) as { rec: Recommendation | null }[]).flatMap((r) => (r.rec ? [r.rec] : []));
}

type PublicRecRow = {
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
  author_name: string | null;
  author_avatar_url: string | null;
  like_count: number;
};

/**
 * A public recommendation by id, readable without signing in (for visitors and link previews); null when it's
 * private or gone. Deduplicated per request.
 */
export const getPublicRec = cache(async (id: string): Promise<Recommendation | null> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_recommendation", { rec_id: id }).maybeSingle();
  const row = data as PublicRecRow | null;
  if (!row) return null;
  const { author_name, author_avatar_url, like_count, ...rec } = row;
  return {
    ...rec,
    is_public: true,
    author: { id: rec.user_id, display_name: author_name, avatar_url: author_avatar_url },
    likes: [{ count: Number(like_count) }],
  };
});

/**
 * The user's own recommendation of the same thing as one they received, if there is one. Same thing = the details that
 * forwarding copies (see `sendToMore`), so sending a received recommendation again reuses the version made before.
 */
export async function ownVersionOf(
  supabase: SupabaseClient,
  userId: string,
  rec: Pick<Recommendation, "category" | "title" | "link_url" | "location_text">,
) {
  const { data, error } = await supabase
    .from("recommendations")
    .select(REC_SELECT)
    .eq("user_id", userId)
    .eq("category", rec.category)
    .eq("title", rec.title)
    .order("created_at", { ascending: false })
    .limit(50);
  const own = asRecs(data).find((r) => r.link_url === rec.link_url && r.location_text === rec.location_text);
  return { own: own ?? null, error };
}

/** The user's watch / ignore marks on the given recommendations, keyed by recommendation id. */
export async function marksFor(supabase: SupabaseClient, userId: string, recIds: string[]) {
  const map = new Map<string, "watch" | "ignore">();
  if (!recIds.length) return map;
  const { data } = await supabase
    .from("recommendation_marks")
    .select("recommendation_id, kind")
    .eq("user_id", userId)
    .in("recommendation_id", recIds);
  for (const r of data ?? []) map.set(r.recommendation_id as string, r.kind as "watch" | "ignore");
  return map;
}
