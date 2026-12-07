import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** Signed-in user + their profile, deduplicated per request; null when signed out. */
export const getOptionalSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, bio")
    .eq("id", data.user.id)
    .single();
  return { supabase, user: data.user, profile: (profile ?? { id: data.user.id, display_name: null, avatar_url: null, bio: null }) as Profile };
});

/**
 * Signed-in user + their profile, deduplicated per request.
 * Redirects to /login when signed out.
 */
export const getSession = cache(async () => {
  const session = await getOptionalSession();
  if (!session) redirect("/login");
  return session;
});
