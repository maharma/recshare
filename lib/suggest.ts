// Shared by the /api/suggest routes (server only).
import { createClient } from "@/lib/supabase/server";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
const MAX_TRACKED = 5_000;
const hits = new Map<string, { start: number; n: number }>();

/** Best-effort per-user limit (per server instance). The provider's own quota is the hard cap. */
function overLimit(userId: string) {
  const now = Date.now();
  const h = hits.get(userId);
  if (!h || now - h.start > WINDOW_MS) {
    if (hits.size >= MAX_TRACKED) hits.clear();
    hits.set(userId, { start: now, n: 1 });
    return false;
  }
  return ++h.n > MAX_PER_WINDOW;
}

/** Returns an error response for signed-out or over-eager callers, otherwise null. */
export async function suggestGuard(): Promise<Response | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (overLimit(data.user.id)) return Response.json({ error: "Too many searches. Try again shortly." }, { status: 429 });
  return null;
}

export const unavailable = () => Response.json({ error: "Search is unavailable right now." }, { status: 502 });
