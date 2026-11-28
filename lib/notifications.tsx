import { displayName } from "@/lib/format";
import { categoryMeta, type AppNotification } from "@/lib/types";

/** Rows from a NOTIFICATION_SELECT query, minus any whose subject has gone (deleted or no longer visible). */
export function asNotifications(data: unknown) {
  return ((data ?? []) as AppNotification[]).filter(
    (n) => !!n.actor && (n.kind === "recommendation" ? !!n.recommendation : !!n.friendship),
  );
}

/** Where tapping a notification takes you. */
export function notificationHref(n: AppNotification) {
  return n.kind === "recommendation" && n.recommendation ? `/r/${n.recommendation.id}` : `/u/${n.actor?.id}`;
}

/** The sentence for a notification, split so the name and title can be emphasised. */
export function notificationParts(n: AppNotification) {
  const who = displayName(n.actor);
  switch (n.kind) {
    case "friend_request":
      return { who, text: "sent you a friend request" };
    case "friend_accepted":
      return { who, text: "accepted your friend request" };
    case "recommendation": {
      const cat = categoryMeta(n.recommendation?.category ?? "other");
      return { who, text: `recommended ${cat.emoji}`, title: n.recommendation?.title ?? "something", after: "to you" };
    }
  }
}

export function NotificationText({ n }: { n: AppNotification }) {
  const p = notificationParts(n);
  return (
    <>
      <span className="font-semibold">{p.who}</span> {p.text}
      {"title" in p && (
        <>
          {" "}
          <span className="font-semibold">{p.title}</span> {p.after}
        </>
      )}
    </>
  );
}
