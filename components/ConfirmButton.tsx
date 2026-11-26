"use client";

import { SubmitButton } from "./SubmitButton";

/** A submit button that asks for confirmation before submitting its form. */
export function ConfirmButton({ message, ...props }: React.ComponentProps<typeof SubmitButton> & { message: string }) {
  return (
    <SubmitButton
      {...props}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    />
  );
}
