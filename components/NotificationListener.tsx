"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { asNotifications, notificationHref, NotificationText } from "@/lib/notifications";
import { NOTIFICATION_SELECT, type AppNotification } from "@/lib/types";
import { Avatar } from "./Avatar";

const TOAST_MS = 6000;
/** After the app has been in the background this long, refresh in case live updates were missed. */
const STALE_MS = 60_000;

/**
 * Listens for new notifications while the app is open: refreshes the page (so badges update) and
 * pops up a toast. Mounted once in the signed-in layout.
 */
export function NotificationListener({ userId, unread }: { userId: string; unread: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [toast, setToast] = useState<AppNotification | null>(null);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    // Loaded after the page is interactive, so the Supabase client (~57 KB gzipped) isn't in first-load JS.
    import("@/lib/supabase/client").then(({ createClient }) => {
      if (cancelled) return;
      const supabase = createClient();
      const channel = supabase
        .channel(`notifications:${userId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
          async (payload) => {
            router.refresh();
            if (pathRef.current === "/notifications") return; // it appears in the list right away
            const { data } = await supabase
              .from("notifications")
              .select(NOTIFICATION_SELECT)
              .eq("id", (payload.new as { id: string }).id)
              .maybeSingle();
            const [n] = asNotifications(data ? [data] : []);
            if (n) setToast(n);
          },
        )
        .subscribe();
      unsubscribe = () => {
        supabase.removeChannel(channel);
      };
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [userId, router]);

  // Badge on the installed app's icon (where supported) matches the bell.
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    (unread ? nav.setAppBadge?.(unread) : nav.clearAppBadge?.())?.catch(() => {});
  }, [unread]);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > STALE_MS) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-4"
    >
      {toast && (
        <div className="card pointer-events-auto flex w-full max-w-md items-center gap-3 p-3 shadow-lg">
          <Link
            href={notificationHref(toast)}
            onClick={() => setToast(null)}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar user={toast.actor} />
            <p className="min-w-0 text-sm leading-snug">
              <NotificationText n={toast} />
            </p>
          </Link>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
