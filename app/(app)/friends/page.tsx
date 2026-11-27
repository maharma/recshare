import Link from "next/link";
import { headers } from "next/headers";
import { Check, X } from "lucide-react";
import { removeFriendship, respondFriendRequest } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { FRIENDSHIP_SELECT, type FriendshipRow } from "@/lib/queries";
import { displayName, timeAgo } from "@/lib/format";
import type { Author } from "@/lib/types";
import { AddFriendForm } from "@/components/AddFriendForm";
import { Avatar } from "@/components/Avatar";
import { InviteButton } from "@/components/InviteButton";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Friends · RecShare" };

function PersonRow({ person, sub, children }: { person: Author; sub?: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Link href={`/u/${person.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={person} />
        <div className="min-w-0">
          <p className="truncate font-medium">{displayName(person)}</p>
          {sub && <p className="text-xs text-muted">{sub}</p>}
        </div>
      </Link>
      {children && <div className="flex shrink-0 gap-2">{children}</div>}
    </li>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted">
        {title}
        {count !== undefined && <span className="ml-1.5 tabular-nums">{count}</span>}
      </h2>
      <ul className="card divide-y divide-line">{children}</ul>
    </section>
  );
}

export default async function FriendsPage() {
  const { supabase, user } = await getSession();
  const [{ data }, h] = await Promise.all([
    supabase.from("friendships").select(FRIENDSHIP_SELECT).order("created_at", { ascending: false }),
    headers(),
  ]);
  const rows = (data ?? []) as unknown as FriendshipRow[];
  const other = (f: FriendshipRow) => (f.requester_id === user.id ? f.addressee : f.requester);

  const incoming = rows.filter((f) => f.status === "pending" && f.addressee_id === user.id);
  const outgoing = rows.filter((f) => f.status === "pending" && f.requester_id === user.id);
  const friends = rows
    .filter((f) => f.status === "accepted")
    .sort((a, b) => displayName(other(a)).localeCompare(displayName(other(b))));

  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const inviteUrl = `${proto}://${host}/login`;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold tracking-tight">Friends</h1>

      <div className="card space-y-4 p-5">
        <AddFriendForm />
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" /> not on RecShare yet? <span className="h-px flex-1 bg-line" />
        </div>
        <InviteButton url={inviteUrl} />
      </div>

      {incoming.length > 0 && (
        <Section title="Friend requests" count={incoming.length}>
          {incoming.map((f) => (
            <PersonRow key={f.id} person={f.requester} sub={`Asked ${timeAgo(f.created_at)}`}>
              <form action={respondFriendRequest}>
                <input type="hidden" name="id" value={f.id} />
                <input type="hidden" name="accept" value="true" />
                <SubmitButton className="px-3 py-2" aria-label={`Accept ${displayName(f.requester)}`}>
                  <Check size={16} />
                  <span className="hidden sm:inline">Accept</span>
                </SubmitButton>
              </form>
              <form action={respondFriendRequest}>
                <input type="hidden" name="id" value={f.id} />
                <SubmitButton variant="ghost" className="px-3 py-2" aria-label={`Decline ${displayName(f.requester)}`}>
                  <X size={16} />
                </SubmitButton>
              </form>
            </PersonRow>
          ))}
        </Section>
      )}

      <Section title="Your friends" count={friends.length}>
        {friends.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-muted">
            No friends yet. Add someone above to start seeing their recommendations.
          </li>
        ) : (
          friends.map((f) => <PersonRow key={f.id} person={other(f)} />)
        )}
      </Section>

      {outgoing.length > 0 && (
        <Section title="Waiting for them to accept" count={outgoing.length}>
          {outgoing.map((f) => (
            <PersonRow key={f.id} person={f.addressee} sub={`Sent ${timeAgo(f.created_at)}`}>
              <form action={removeFriendship}>
                <input type="hidden" name="id" value={f.id} />
                <SubmitButton variant="ghost" className="px-3 py-2 text-muted" pendingText="Cancelling…">
                  Cancel
                </SubmitButton>
              </form>
            </PersonRow>
          ))}
        </Section>
      )}
    </div>
  );
}
