"use client";

import { useActionState, useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";
import { sendFriendRequest } from "@/lib/actions";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

export function AddFriendForm() {
  const [state, action] = useActionState(sendFriendRequest, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.message) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <label htmlFor="contact" className="label">
        Add a friend by email or mobile number
      </label>
      <div className="flex gap-2">
        <input
          id="contact"
          name="contact"
          className="input"
          required
          autoComplete="off"
          placeholder="friend@example.com or +91 98765 43210"
        />
        <SubmitButton className="shrink-0" aria-label="Send friend request">
          <UserPlus size={16} />
          <span className="hidden sm:inline">Add</span>
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
