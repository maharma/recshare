import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server Supabase client that bypasses RLS, or null when the secret key isn't configured here.
 * Import only from server code (actions, routes).
 */
export function createAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !secret) return null;
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
