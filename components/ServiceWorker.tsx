"use client";

import { useEffect } from "react";

/** Registers /sw.js in production so the app can be installed and shows an offline page. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Not fatal: the site still works, it just isn't installable/offline-aware.
    });
  }, []);
  return null;
}
