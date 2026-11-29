import Link from "next/link";
import { Check, X } from "lucide-react";
import { respondFriendRequest } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { asNotifications, notificationHref, NotificationText } from "@/lib/notifications";
import { displayName, timeAgo } from "@/lib/format";
import { NOTIFICATION_SELECT, type AppNotification } from "@/lib/types";
import { Avatar } from "@/components/Avatar";
import { EmailToggle } from "@/components/EmailToggle";
import { EmptyState } from "@/components/EmptyState";
import { MarkNotificationsRead, NotificationRow } from "@/components/MarkNotificationsRead";
import { PushToggle } from "@/components/PushToggle";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Notifications · Tipster" };

const LIMIT = 50;

/** Accept / decline buttons while a friend request is still waiting for an answer. */
function RequestActions({ n }: { n: AppNotification }) {
  if (n.friendship?.status === "accepted") return <span className="shrink-0 text-xs text-muted">Friends ✓</span>;
  return (
    <div className="flex shrink-0 gap-2">
      <form action={respondFriendRequest}>
        <input type="hidden" name="id" value={n.friendship!.id} />
        <input type="hidden" name="accept" value="true" />
        <SubmitButton className="px-3 py-2" aria-label={`Accept ${displayName(n.actor)}`}>
          <Check size={16} />
          <span className="hidden sm:inline">Accept</span>
        </SubmitButton>
      </form>
      <form action={respondFriendRequest}>
        <input type="hidden" name="id" value={n.friendship!.id} />
        <SubmitButton variant="ghost" className="px-3 py-2" aria-label={`Decline ${displayName(n.actor)}`}>
          <X size={16} />
        </SubmitButton>
      </form>
    </div>
  );
}

export default async function NotificationsPage() {
  const { supabase, user } = await getSession();
  const [{ data, error }, { count }, { data: contacts }] = await Promise.all([
    supabase
      .from("notifications")
      .select(NOTIFICATION_SELECT)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null),
    supabase.from("profile_contacts").select("email_notifications").eq("user_id", user.id).maybeSingle(),
  ]);
  const items = asNotifications(data);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight">Notifications</h1>
      <MarkNotificationsRead unread={count ?? 0} />
      <PushToggle />
      {user.email && contacts && <EmailToggle on={contacts.email_notifications} email={user.email} />}

      {error ? (
        <p className="text-sm text-danger">Couldn&apos;t load notifications: {error.message}</p>
      ) : items.length === 0 ? (
        <EmptyState emoji="🔔" title="You're all caught up">
          Friend requests, accepted requests and recommendations sent to you will show up here.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {items.map((n) => (
            <NotificationRow key={n.id} unread={!n.read_at}>
              <Link href={notificationHref(n)} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar user={n.actor} />
                <div className="min-w-0">
                  <p className="text-sm leading-snug">
                    <NotificationText n={n} />
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{timeAgo(n.created_at)}</p>
                </div>
              </Link>
              {n.kind === "friend_request" && <RequestActions n={n} />}
            </NotificationRow>
          ))}
        </ul>
      )}
    </div>
  );
}
