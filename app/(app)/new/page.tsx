import Link from "next/link";
import { getSession } from "@/lib/session";
import { listFriends, recentRecipientIds } from "@/lib/queries";
import { RecForm } from "@/components/RecForm";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Recommend something · Tipster" };

export default async function NewRecPage() {
  const { supabase, user } = await getSession();
  const [friends, recentIds] = await Promise.all([
    listFriends(supabase, user.id),
    recentRecipientIds(supabase, user.id),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Recommend something</h1>
        <p className="text-sm text-muted">Only the friends you send it to will see it.</p>
      </div>
      {friends.length === 0 ? (
        <EmptyState emoji="👋" title="Add a friend first">
          <p>Recommendations go to your friends. Add a friend, and once they accept, you can start recommending.</p>
          <Link href="/friends" className="btn-primary mt-5">
            Add friends
          </Link>
        </EmptyState>
      ) : (
        <div className="card p-5">
          <RecForm friends={friends} recentIds={recentIds} placesEnabled={!!process.env.GOOGLE_PLACES_API_KEY} />
        </div>
      )}
    </div>
  );
}
