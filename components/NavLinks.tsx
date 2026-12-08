"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, House, Plus, Users } from "lucide-react";
import clsx from "clsx";
import type { Author } from "@/lib/types";
import { Avatar } from "./Avatar";

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">
      {n > 9 ? "9+" : n}
    </span>
  );
}

/** Bell linking to /notifications, with the unread count. */
export function NotificationBell({ unread, className }: { unread: number; className?: string }) {
  const isActive = useActive();
  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className={clsx(
        "rounded-lg p-2 transition",
        isActive("/notifications") ? "text-ink" : "text-muted hover:text-ink",
        className,
      )}
    >
      <span className="relative block">
        <Bell size={20} />
        <Badge n={unread} />
      </span>
    </Link>
  );
}

/** Top-bar navigation (desktop). */
export function TopNav({ me, pending, unread }: { me: Author; pending: number; unread: number }) {
  const isActive = useActive();
  const link = (href: string) =>
    clsx(
      "relative rounded-lg px-3 py-2 text-sm font-medium transition",
      isActive(href) ? "text-ink" : "text-muted hover:text-ink",
    );
  return (
    <nav className="hidden items-center gap-1 sm:flex">
      <Link href="/" className={link("/")}>
        Feed
      </Link>
      <Link href="/explore" className={link("/explore")}>
        Explore
      </Link>
      <Link href="/friends" className={link("/friends")}>
        <span className="relative">
          Friends
          <Badge n={pending} />
        </span>
      </Link>
      <Link href="/new" className="btn-primary ml-2 py-2">
        <Plus size={16} /> Recommend
      </Link>
      <NotificationBell unread={unread} className="ml-1" />
      <Link href="/me" className="ml-1 rounded-full ring-offset-2 ring-offset-bg hover:ring-2 hover:ring-line" aria-label="Your profile">
        <Avatar user={me} size="sm" />
      </Link>
    </nav>
  );
}

/** Bottom tab bar (mobile). */
export function BottomNav({ me, pending }: { me: Author; pending: number }) {
  const isActive = useActive();
  const tab = (href: string) =>
    clsx("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium", isActive(href) ? "text-accent" : "text-muted");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <div className="mx-auto flex max-w-md items-end">
        <Link href="/" className={tab("/")}>
          <House size={22} />
          Feed
        </Link>
        <Link href="/explore" className={tab("/explore")}>
          <Compass size={22} />
          Explore
        </Link>
        <Link href="/new" className={tab("/new")} aria-label="Recommend something">
          <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lg">
            <Plus size={24} />
          </span>
          Recommend
        </Link>
        <Link href="/friends" className={tab("/friends")}>
          <span className="relative">
            <Users size={22} />
            <Badge n={pending} />
          </span>
          Friends
        </Link>
        <Link href="/me" className={tab("/me")}>
          <span className={clsx("rounded-full", isActive("/me") && "ring-2 ring-accent")}>
            <Avatar user={me} size="sm" />
          </span>
          You
        </Link>
      </div>
    </nav>
  );
}
