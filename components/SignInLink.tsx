"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { loginHref } from "@/lib/returnTo";

/** Sign-in button for signed-out visitors, coming back to this page afterwards. */
export function SignInLink({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <Link href={loginHref(pathname)} className={className}>
      Sign in
    </Link>
  );
}
