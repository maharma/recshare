"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function InviteButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function onClick() {
    const text = "I'm sharing movies, books and places I love on RecShare. Join me!";
    if (navigator.share) {
      try {
        await navigator.share({ title: "RecShare", text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this invite link:", url);
    }
  }

  return (
    <button type="button" onClick={onClick} className="btn-ghost w-full">
      {copied ? <Check size={16} /> : <Share2 size={16} />}
      {copied ? "Invite copied" : "Invite friends to RecShare"}
    </button>
  );
}
