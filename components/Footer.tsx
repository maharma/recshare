import Link from "next/link";
import { MessageSquare } from "lucide-react";
import clsx from "clsx";

/** Feedback button, copyright and publisher credit (shown on the profile page). */
export function Footer({ className }: { className?: string }) {
  return (
    <footer className={clsx("space-y-1 text-center text-xs text-muted", className)}>
      <Link href="/feedback" className="btn-ghost mb-4">
        <MessageSquare size={16} /> Send feedback
      </Link>
      <p className="space-x-4">
        <Link href="/privacy" className="font-medium text-ink hover:underline">
          Privacy policy
        </Link>
        <Link href="/terms" className="font-medium text-ink hover:underline">
          Terms of service
        </Link>
      </p>
      <p>© {new Date().getFullYear()} M3Power Technology. All rights reserved.</p>
      <p>Developed and published by Mahesh Moningi</p>
    </footer>
  );
}
