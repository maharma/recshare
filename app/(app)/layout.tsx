import Link from "next/link";
import { redirect } from "next/navigation";
import { getOptionalSession } from "@/lib/session";
import { InstallPrompt } from "@/components/InstallPrompt";
import { BottomNav, NotificationBell, TopNav } from "@/components/NavLinks";
import { NotificationListener } from "@/components/NotificationListener";
import { SignInLink } from "@/components/SignInLink";

function Logo() {
  return (
    <span className="flex items-center gap-2 font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base">⭐</span>
      Tipster
    </span>
  );
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getOptionalSession();
  // Signed out: the middleware only lets visitors this far for a shared recommendation's page or the feedback page.
  if (!session) {
    return (
      <>
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
            {/* Visitors who opened a shared link can find out what Tipster is. */}
            <Link href="/">
              <Logo />
            </Link>
            <SignInLink className="btn-primary py-2" />
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 pt-5 pb-12">{children}</main>
      </>
    );
  }

  const { supabase, user, profile } = session;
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
          <Link href="/">
            <Logo />
          </Link>
          <TopNav me={profile} pending={pending} unread={unread} />
          <NotificationBell unread={unread} className="-mr-2 sm:hidden" />
        </div>
      </header>
      <NotificationListener userId={user.id} unread={unread} />
      <main className="mx-auto max-w-2xl px-4 pt-5 pb-28 sm:pb-12">{children}</main>
      <BottomNav me={profile} pending={pending} />
      {/* Only once signed in and set up: not on the home page, sign-in or a shared recommendation's page. */}
      <InstallPrompt />
    </>
  );
}
