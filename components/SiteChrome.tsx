import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { AppIcon } from "@/lib/appIcon";

// Header and footer for the public pages (home page, privacy policy, terms), which signed-out visitors see.

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
      <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <AppIcon size={32} />
        Tipster
      </Link>
      <Link href="/login" className="btn-ghost py-2">
        Sign in
      </Link>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-8 text-sm text-muted md:flex-row md:justify-between">
        <span className="flex items-center gap-2 font-semibold text-ink">
          <AppIcon size={22} />
          Tipster
        </span>
        <p>© {new Date().getFullYear()} M3Power Technology. All rights reserved.</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium text-ink">
          <Link href="/feedback" className="flex items-center gap-1.5 hover:underline">
            <MessageSquare size={15} aria-hidden /> Send feedback
          </Link>
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
          <Link href="/login" className="hover:underline">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
