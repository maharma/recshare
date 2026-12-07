"use client";

import { useActionState } from "react";
import { sendFeedback } from "@/lib/actions";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

export function FeedbackForm() {
  const [state, action] = useActionState(sendFeedback, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="message" className="label">
          Your feedback
        </label>
        <textarea
          id="message"
          name="message"
          className="input min-h-32 resize-y"
          required
          maxLength={2000}
          placeholder="Something not working, or an idea to make Tipster better?"
          autoFocus
        />
      </div>
      {/* Honeypot: hidden from people, but bots fill in every field. sendFeedback drops anything with it set. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Sending…">
        Send feedback
      </SubmitButton>
    </form>
  );
}
