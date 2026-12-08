"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Globe, Lock } from "lucide-react";
import { setRecommendationPublic } from "@/lib/actions";
import { ShareLinkButton } from "./ShareLinkButton";

/** On your own recommendation: whether it's public (on Explore and open to anyone with the link), a switch, and its share button. */
export function VisibilityToggle({ id, title, isPublic }: { id: string; title: string; isPublic: boolean }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useOptimistic(isPublic);
  const [error, setError] = useState<string>();

  function toggle() {
    setError(undefined);
    startTransition(async () => {
      setState(!state);
      const res = await setRecommendationPublic(id, !state);
      if (res.error) setError(res.error);
    });
  }

  const Icon = state ? Globe : Lock;
  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2">
        <Icon size={16} className="mt-0.5 shrink-0" />
        <span>
          {state
            ? "Public: it's on Explore, and anyone with the link can see it."
            : "Private: only you and the friends you send it to can see it."}{" "}
          <button
            type="button"
            onClick={toggle}
            disabled={pending}
            className="font-medium whitespace-nowrap text-accent disabled:opacity-60"
          >
            {state ? "Make private" : "Make public"}
          </button>
          {error && (
            <span role="alert" className="block text-xs text-danger">
              {error}
            </span>
          )}
        </span>
      </p>
      {state && <ShareLinkButton id={id} title={title} variant="button" />}
    </div>
  );
}
