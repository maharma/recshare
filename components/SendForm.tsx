"use client";

import { useActionState, useState } from "react";
import { sendToMore } from "@/lib/actions";
import type { Author } from "@/lib/types";
import { FormMessage } from "./FormMessage";
import { RecipientPicker } from "./RecipientPicker";
import { SubmitButton } from "./SubmitButton";

/** Sends a recommendation, yours or one you received, to more friends. */
export function SendForm({
  recId,
  friends,
  recentIds,
  askNote = false,
}: {
  recId: string;
  /** The ones who don't have it from you yet. */
  friends: Author[];
  recentIds: string[];
  /** Offer to add your own note: for one you received, the first time you send it on. */
  askNote?: boolean;
}) {
  const [state, action] = useActionState(sendToMore, undefined);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [note, setNote] = useState(""); // in state, so a failed send doesn't clear it
  const allSelected = friends.every((f) => selected.has(f.id));

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={recId} />

      <fieldset>
        <div className="mb-1.5 flex items-baseline justify-between">
          <legend className="label mb-0">Send to</legend>
          {friends.length > 1 && (
            <button
              type="button"
              onClick={() => setSelected(allSelected ? new Set() : new Set(friends.map((f) => f.id)))}
              className="text-sm font-medium text-accent"
            >
              {allSelected ? "Clear" : "Select all"}
            </button>
          )}
        </div>
        <RecipientPicker friends={friends} recentIds={recentIds} selected={selected} onChange={setSelected} />
      </fieldset>

      {askNote && (
        <div>
          <label htmlFor="description" className="label">
            Why do you recommend it? <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            className="input min-h-24 resize-y"
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add your own note…"
          />
        </div>
      )}

      <FormMessage state={state} />

      <SubmitButton className="w-full" disabled={selected.size === 0} pendingText="Sending…">
        {selected.size > 1 ? `Send to ${selected.size} friends` : "Send"}
      </SubmitButton>
    </form>
  );
}
