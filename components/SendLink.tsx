import Link from "next/link";
import { Send } from "lucide-react";
import { LinkPending } from "./LinkPending";

/** On a recommendation you received: pass it on to your own friends. */
export function SendLink({ id, title }: { id: string; title: string }) {
  return (
    <Link
      href={`/r/${id}/send`}
      aria-label={`Send “${title}” to friends`}
      title="Send to friends"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-muted transition hover:text-ink"
    >
      <Send size={17} /> Send
      <LinkPending />
    </Link>
  );
}
