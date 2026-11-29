"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Mail, MailX } from "lucide-react";
import { setEmailNotifications } from "@/lib/actions";

/** Turns emails about recommendations and friend requests on or off for this person. */
export function EmailToggle({ on, email }: { on: boolean; email: string }) {
  const [pending, startTransition] = useTransition();
  const [enabled, setEnabled] = useOptimistic(on);
  const [error, setError] = useState<string>();

  function toggle() {
    setError(undefined);
    startTransition(async () => {
      setEnabled(!on);
      const res = await setEmailNotifications(!on).catch(() => ({ error: "Couldn't save that. Please try again." }));
      if (res.error) setError(res.error);
    });
  }

  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          {enabled ? <Mail size={18} /> : <MailX size={18} />}
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{enabled ? "Emails are on" : "Emails are off"}</p>
          <p className="mt-0.5 break-words text-muted">
            {enabled
              ? `We email ${email} about recommendations and friend requests.`
              : "Get an email about recommendations and friend requests."}
          </p>
        </div>
      </div>
      <div className="pl-12">
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          className={enabled ? "btn-ghost py-2 text-muted" : "btn-primary py-2"}
        >
          {enabled ? "Turn off" : "Turn on"}
        </button>
      </div>
      {error && (
        <p role="alert" className="pl-12 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
