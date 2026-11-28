"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { markNotificationsRead } from "@/lib/actions";

/**
 * Marks notifications read once they're on screen (all of them, or just those about one recommendation),
 * which also clears the bell badge. Renders nothing.
 */
export function MarkNotificationsRead({ unread, recommendationId }: { unread: number; recommendationId?: string }) {
  useEffect(() => {
    if (unread > 0) markNotificationsRead(recommendationId).catch(() => {});
  }, [unread, recommendationId]);
  return null;
}

/**
 * A notification list row. Remembers whether it was unread when it first appeared, so it stays
 * highlighted after the page refreshes with everything marked read.
 */
export function NotificationRow({ unread, children }: { unread: boolean; children: React.ReactNode }) {
  const [highlight] = useState(unread);
  return (
    <li className={clsx("relative flex items-center gap-3 px-4 py-3", highlight && "bg-accent-soft/60")}>
      {highlight && <span className="sr-only">New: </span>}
      {children}
      {highlight && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-accent" />}
    </li>
  );
}
