"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import clsx from "clsx";

/** Shares a public recommendation's link with the phone's share sheet, or copies it where there isn't one. */
export function ShareLinkButton({
  id,
  title,
  variant = "pill",
}: {
  id: string;
  title: string;
  /** "pill" sits in a recommendation's row of actions; "button" stands on its own. */
  variant?: "pill" | "button";
}) {
  const [copied, setCopied] = useState(false);

  async function onClick() {
    const url = `${window.location.origin}/r/${id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `Check out “${title}” on Tipster`, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link:", url);
    }
  }

  const Icon = copied ? Check : Share2;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Share a link to “${title}”`}
      title="Share link"
      className={clsx(
        variant === "button"
          ? "btn-ghost py-2"
          : "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-muted transition hover:text-ink",
      )}
    >
      <Icon size={variant === "button" ? 16 : 17} />
      <span className={clsx(variant === "pill" && "hidden sm:inline")}>
        {copied ? "Link copied" : variant === "button" ? "Share link" : "Share"}
      </span>
    </button>
  );
}
