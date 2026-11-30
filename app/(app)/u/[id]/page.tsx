import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check, UserMinus, X } from "lucide-react";
import { removeFriendship, respondFriendRequest } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { asReceived, likedIds, receivedSelect } from "@/lib/queries";
import { isCategory, type Profile } from "@/lib/types";
import { displayName } from "@/lib/format";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ConfirmButton } from "@/components/ConfirmButton";
import { EmptyState } from "@/components/EmptyState";
import { ProfileHeader } from "@/components/ProfileHeader";
import { RecCard } from "@/components/RecCard";
import { SubmitButton } from "@/components/SubmitButton";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const { supabase, user } = await getSession();
  if (id === user.id) redirect("/me");
  const category = isCategory(sp.c) ? sp.c : null;

  const [{ data: profileRow }, { data: friendship }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url, bio").eq("id", id).maybeSingle(),
    supabase
      .from("friendships")
      .select("id, status, requester_id")
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${user.id})`)
      .maybeSingle(),
  ]);
  if (!profileRow) notFound();
  const profile = profileRow as Profile;
  const name = displayName(profile);
  const isFriend = friendship?.status === "accepted";
  const theyAsked = friendship?.status === "pending" && friendship.requester_id === id;

  let recs = asReceived([]);
  let recCount = 0;
  if (isFriend) {
    let query = supabase
      .from("recommendation_recipients")
      .select(receivedSelect())
      .eq("recipient_id", user.id)
      .eq("rec.user_id", id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (category) query = query.eq("rec.category", category);
    const [{ data }, { count }] = await Promise.all([
      query,
      supabase.from("recommendations").select("id", { count: "exact", head: true }).eq("user_id", id),
    ]);
    recs = asReceived(data);
    recCount = count ?? 0;
  }
  const liked = await likedIds(supabase, user.id, recs.map((r) => r.id));

  return (
    <div className="space-y-4">
      <Link href="/friends" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Friends
      </Link>

      <ProfileHeader profile={profile} stats={isFriend ? [{ label: recCount === 1 ? "rec" : "recs", value: recCount }] : []}>
        {isFriend && (
          <form action={removeFriendship}>
            <input type="hidden" name="id" value={friendship.id} />
            <ConfirmButton variant="ghost" className="py-2 text-muted" message={`Remove ${name} from your friends?`} pendingText="Removing…">
              <UserMinus size={14} /> Unfriend
            </ConfirmButton>
          </form>
        )}
        {theyAsked && (
          <>
            <form action={respondFriendRequest}>
              <input type="hidden" name="id" value={friendship.id} />
              <input type="hidden" name="accept" value="true" />
              <SubmitButton className="py-2" pendingText="Accepting…">
                <Check size={14} /> Accept request
              </SubmitButton>
            </form>
            <form action={respondFriendRequest}>
              <input type="hidden" name="id" value={friendship.id} />
              <SubmitButton variant="ghost" className="py-2" pendingText="Declining…">
                <X size={14} /> Decline
              </SubmitButton>
            </form>
          </>
        )}
      </ProfileHeader>

      {isFriend ? (
        <>
          <h2 className="pt-2 font-semibold">What {name} recommended to you</h2>
          <CategoryFilter active={category} basePath={`/u/${id}`} />
          {recs.length === 0 ? (
            <EmptyState emoji="🌱" title={category ? "None in this category yet" : `${name} hasn't sent you anything yet`} />
          ) : (
            <ul className="space-y-3">
              {recs.map((rec) => (
                <li key={rec.id}>
                  <RecCard rec={rec} liked={liked.has(rec.id)} showAuthor={false} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <EmptyState emoji="🔒" title={`Only ${name}'s friends can see their recommendations`}>
          {friendship?.status === "pending" && !theyAsked
            ? "Your friend request is waiting for them to accept."
            : theyAsked
              ? "Accept their request to see what they recommend."
              : "Add them as a friend from the Friends page using their email or mobile number."}
        </EmptyState>
      )}
    </div>
  );
}
