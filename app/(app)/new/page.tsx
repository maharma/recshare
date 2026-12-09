import { getSession } from "@/lib/session";
import { listFriends, recentRecipientIds } from "@/lib/queries";
import { RecForm } from "@/components/RecForm";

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
        <p className="text-sm text-muted">Send it to friends now, or save it and share it later.</p>
      </div>
      <div className="card p-5">
        <RecForm userId={user.id} friends={friends} recentIds={recentIds} />
      </div>
    </div>
  );
}
