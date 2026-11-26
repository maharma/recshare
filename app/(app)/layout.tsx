import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { BottomNav, TopNav } from "@/components/NavLinks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getSession();
  if (!profile.display_name) redirect("/welcome");

  const { count } = await supabase
    .from("friendships")
    .select("id", { count: "exact", head: true })
    .eq("addressee_id", user.id)
    .eq("status", "pending");
  const pending = count ?? 0;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base">⭐</span>
            RecShare
          </Link>
          <TopNav me={profile} pending={pending} />
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-5 pb-28 sm:pb-12">{children}</main>
      <BottomNav me={profile} pending={pending} />
    </>
  );
}
