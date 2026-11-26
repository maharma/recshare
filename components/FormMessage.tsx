import type { FormState } from "@/lib/actions";

export function FormMessage({ state }: { state: FormState }) {
  if (state?.error)
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  if (state?.message)
    return (
      <p role="status" className="text-sm text-ink">
        {state.message}
      </p>
    );
  return null;
}
