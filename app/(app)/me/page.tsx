import Link from "next/link";
import { EyeOff, LogOut, Pencil } from "lucide-react";
import { signOut } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { asRecs, likedIds, recipientsByRec } from "@/lib/queries";
import { isCategory, REC_SELECT } from "@/lib/types";
import { CategoryFilter } from "@/components/CategoryFilter";
import { EmptyState } from "@/components/EmptyState";
import { Footer } from "@/components/Footer";
import { ProfileHeader } from "@/components/ProfileHeader";
import { RecCard } from "@/components/RecCard";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Your profile · Tipster" };

export default async function MePage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const sp = await searchParams;
  const category = isCategory(sp.c) ? sp.c : null;
  const { supabase, user, profile } = await getSession();

  let query = supabase
    .from("recommendations")
    .select(REC_SELECT)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (category) query = query.eq("category", category);

  const [{ data }, { count: recCount }, { count: friendCount }] = await Promise.all([
    query,
    supabase.from("recommendations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
  ]);
  const recs = asRecs(data);
  const recIds = recs.map((r) => r.id);
  const [liked, sentTo] = await Promise.all([likedIds(supabase, user.id, recIds), recipientsByRec(supabase, recIds)]);

  return (
    <div className="space-y-4">
      <ProfileHeader
        profile={profile}
        stats={[
          { label: recCount === 1 ? "rec" : "recs", value: recCount ?? 0 },
          { label: friendCount === 1 ? "friend" : "friends", value: friendCount ?? 0 },
        ]}
      >
        <Link href="/profile" className="btn-ghost py-2">
          <Pencil size={14} /> Edit profile
        </Link>
        <Link href="/me/ignored" className="btn-ghost py-2">
          <EyeOff size={14} /> Ignored
        </Link>
        <form action={signOut}>
          <SubmitButton variant="ghost" className="py-2 text-muted" pendingText="Signing out…">
            <LogOut size={14} /> Sign out
          </SubmitButton>
        </form>
      </ProfileHeader>

      <div className="flex items-center justify-between pt-2">
        <h2 className="font-semibold">Sent by you</h2>
        <Link href="/new" className="text-sm font-medium text-accent">
          + Recommend something
        </Link>
      </div>
      <CategoryFilter active={category} basePath="/me" />

      {recs.length === 0 ? (
        <EmptyState emoji="✨" title={category ? "None in this category yet" : "You haven't recommended anything yet"}>
          <Link href="/new" className="btn-primary mt-3">
            Recommend something
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {recs.map((rec) => (
            <li key={rec.id}>
              <RecCard rec={rec} liked={liked.has(rec.id)} showAuthor={false} sentTo={sentTo.get(rec.id) ?? []} />
            </li>
          ))}
        </ul>
      )}

      <Footer className="pt-8" />
    </div>
  );
}
