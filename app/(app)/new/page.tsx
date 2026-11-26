import { getSession } from "@/lib/session";
import { listFriends } from "@/lib/queries";
import { RecForm } from "@/components/RecForm";

export const metadata = { title: "Recommend something · RecShare" };

export default async function NewRecPage() {
  const { supabase, user } = await getSession();
  const friends = await listFriends(supabase, user.id);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Recommend something</h1>
        <p className="text-sm text-muted">Only the friends you send it to will see it.</p>
      </div>
      <div className="card p-5">
        <RecForm friends={friends} />
      </div>
    </div>
  );
}
