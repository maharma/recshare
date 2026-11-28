"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/lib/actions";
import { unsubscribeThisDevice } from "./PushToggle";
import { SubmitButton } from "./SubmitButton";

/** Signs out, first stopping push notifications to this device so the next person on it doesn't get them. */
export function SignOutButton() {
  return (
    <form
      action={async () => {
        await unsubscribeThisDevice();
        await signOut();
      }}
    >
      <SubmitButton variant="ghost" className="py-2 text-muted" pendingText="Signing out…">
        <LogOut size={14} /> Sign out
      </SubmitButton>
    </form>
  );
}
