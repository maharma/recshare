import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { asRecs, likedIds } from "@/lib/queries";
import { REC_SELECT } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { RecCard } from "@/components/RecCard";

export const metadata = { title: "Ignored · RecShare" };

export default async function IgnoredPage() {
  const { supabase, user } = await getSession();

  // Embedded marks are RLS-limited to your own, so the inner join keeps only recs you ignored.
  const { data, error } = await supabase
    .from("recommendations")
    .select(`${REC_SELECT}, mark:recommendation_marks!inner(kind)`)
    .eq("mark.kind", "ignore")
    .neq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const recs = asRecs(data);
  const liked = await likedIds(supabase, user.id, recs.map((r) => r.id));

  return (
    <div className="space-y-4">
      <Link href="/me" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Profile
      </Link>
      <div>
        <h1 className="text-xl font-bold tracking-tight">Ignored</h1>
        <p className="text-sm text-muted">Recommendations you&apos;ve hidden from your feed. Restore one to bring it back.</p>
      </div>

      {error && <p className="text-sm text-danger">Couldn&apos;t load your ignored list: {error.message}</p>}

      {!error && recs.length === 0 ? (
        <EmptyState emoji="🙈" title="Nothing ignored">
          Tap <span className="font-medium">Ignore</span> on a recommendation in your feed to hide it.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {recs.map((rec) => (
            <li key={rec.id}>
              <RecCard rec={rec} liked={liked.has(rec.id)} mark="ignore" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
