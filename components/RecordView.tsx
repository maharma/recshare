"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Counts a view of a public recommendation for Explore's "Most viewed", once per device. It runs in the browser, so
 * link-preview bots and prefetches don't count. The database skips the author's own views.
 */
export function RecordView({ id }: { id: string }) {
  useEffect(() => {
    const key = `tipster:viewed:${id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // Storage blocked: count this view anyway.
    }
    // Supabase sends the request only once it's awaited or then-ed.
    createClient()
      .rpc("record_recommendation_view", { rec_id: id })
      .then(() => {});
  }, [id]);
  return null;
}
