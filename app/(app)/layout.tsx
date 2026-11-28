import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { BottomNav, NotificationBell, TopNav } from "@/components/NavLinks";
import { NotificationListener } from "@/components/NotificationListener";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getSession();
  if (!profile.display_name) redirect("/welcome");

  const [{ count: pendingCount }, { count: unreadCount }] = await Promise.all([
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("addressee_id", user.id)
      .eq("status", "pending"),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null),
  ]);
  const pending = pendingCount ?? 0;
  const unread = unreadCount ?? 0;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base">⭐</span>
            Tipster
          </Link>
          <TopNav me={profile} pending={pending} unread={unread} />
          <NotificationBell unread={unread} className="-mr-2 sm:hidden" />
        </div>
      </header>
      <NotificationListener userId={user.id} unread={unread} />
      <main className="mx-auto max-w-2xl px-4 pt-5 pb-28 sm:pb-12">{children}</main>
      <BottomNav me={profile} pending={pending} />
    </>
  );
}
