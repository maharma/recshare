import type { SupabaseClient } from "@supabase/supabase-js";
import { REC_SELECT, type Author, type Recommendation } from "@/lib/types";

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

/** Friends a recommendation was sent to (only the author can see the full list). */
export async function listRecipients(supabase: SupabaseClient, recId: string): Promise<Author[]> {
  const { data } = await supabase
    .from("recommendation_recipients")
    .select("recipient:profiles!recommendation_recipients_recipient_id_fkey(id, display_name, avatar_url)")
    .eq("recommendation_id", recId);
  return ((data ?? []) as unknown as { recipient: Author | null }[]).flatMap((r) => (r.recipient ? [r.recipient] : []));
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
  const map = new Map<string, Author[]>();
  if (!recIds.length) return map;
  const { data } = await supabase
    .from("recommendation_recipients")
    .select(
      "recommendation_id, recipient:profiles!recommendation_recipients_recipient_id_fkey(id, display_name, avatar_url)",
    )
    .in("recommendation_id", recIds);
  for (const row of (data ?? []) as unknown as { recommendation_id: string; recipient: Author | null }[]) {
    if (!row.recipient) continue;
    map.set(row.recommendation_id, [...(map.get(row.recommendation_id) ?? []), row.recipient]);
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
