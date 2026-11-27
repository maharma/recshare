"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import clsx from "clsx";

/**
 * Submit button that shows a spinner (and optional `pendingText`) while its form's server action runs.
 * While pending, the spinner replaces the button's content so icon-only buttons show progress too.
 */
export function SubmitButton({
  children,
  variant = "primary",
  className,
  disabled,
  pendingText,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost"; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className={clsx(variant === "primary" ? "btn-primary" : "btn-ghost", pending && "cursor-wait", className)}
      {...rest}
    >
      {pending ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
