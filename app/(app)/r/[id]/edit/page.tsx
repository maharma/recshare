import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { asRecs, listFriends, listRecipients, recentRecipientIds } from "@/lib/queries";
import { REC_SELECT } from "@/lib/types";
import { RecForm } from "@/components/RecForm";

export const metadata = { title: "Edit recommendation · Tipster" };

export default async function EditRecPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getSession();
  const { data } = await supabase
    .from("recommendations")
    .select(REC_SELECT)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) notFound();
  const [rec] = asRecs([data]);
  const [friends, recipients, recentIds] = await Promise.all([
    listFriends(supabase, user.id),
    listRecipients(supabase, rec.id),
    recentRecipientIds(supabase, user.id),
  ]);

  return (
    <div className="space-y-5">
      <Link href={`/r/${rec.id}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Back
      </Link>
      <h1 className="text-xl font-bold tracking-tight">Edit recommendation</h1>
      <div className="card p-5">
        <RecForm userId={user.id} rec={rec} friends={friends} recentIds={recentIds} initialRecipients={recipients.filter((r) => !r.via_link).map((r) => r.id)} />
      </div>
    </div>
  );
}
