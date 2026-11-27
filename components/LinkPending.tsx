"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";

/** Place inside a <Link>: shows a small spinner while that link's navigation is in flight. */
export function LinkPending({ size = 13 }: { size?: number }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 size={size} aria-label="Loading" className="ml-1.5 inline animate-spin" /> : null;
}
