"use client";

import { useActionState } from "react";
import { saveProfile } from "@/lib/actions";
import type { Profile } from "@/lib/types";
import { FormMessage } from "./FormMessage";
import { ImagePicker } from "./ImagePicker";
import { SubmitButton } from "./SubmitButton";

export function ProfileForm({
  profile,
  contacts,
  signInEmail,
  signInPhone,
  onboarding = false,
}: {
  profile: Profile;
  contacts: { email: string | null; phone: string | null } | null;
  signInEmail: string | null;
  signInPhone: string | null;
  onboarding?: boolean;
}) {
  const [state, action] = useActionState(saveProfile, undefined);

  return (
    <form action={action} className="space-y-5">
      {onboarding && <input type="hidden" name="next" value="home" />}

      <ImagePicker name="avatar" initialUrl={profile.avatar_url} round label="Add a profile photo" />

      <div>
        <label htmlFor="display_name" className="label">
          Your name
        </label>
        <input
          id="display_name"
          name="display_name"
          className="input"
          required
          maxLength={60}
          autoComplete="name"
          defaultValue={profile.display_name ?? ""}
          placeholder="How friends know you"
          autoFocus={onboarding}
        />
      </div>

      <div>
        <label htmlFor="bio" className="label">
          About you <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="bio"
          name="bio"
          className="input min-h-20 resize-y"
          maxLength={280}
          defaultValue={profile.bio ?? ""}
          placeholder="Sci-fi nerd, always hunting for the best dosa in town"
        />
      </div>

      <div className="rounded-xl bg-soft p-4">
        <p className="mb-3 text-sm text-muted">
          Friends find you by your email or mobile number. These stay private and are never shown to anyone.
        </p>
        <div className="space-y-3">
          {signInEmail ? (
            <p className="text-sm">
              <span className="text-muted">Email: </span>
              {signInEmail}
            </p>
          ) : (
            <div>
              <label htmlFor="email" className="label">
                Email <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                autoComplete="email"
                defaultValue={contacts?.email ?? ""}
                placeholder="you@example.com"
              />
            </div>
          )}
          {signInPhone ? (
            <p className="text-sm">
              <span className="text-muted">Mobile: </span>+{signInPhone.replace(/^\+/, "")}
            </p>
          ) : (
            <div>
              <label htmlFor="phone" className="label">
                Mobile number <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                className="input"
                autoComplete="tel"
                inputMode="tel"
                defaultValue={contacts?.phone ? `+${contacts.phone}` : ""}
                placeholder="With country code, e.g. +91 98765 43210"
              />
            </div>
          )}
        </div>
      </div>

      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Saving…">{onboarding ? "Continue" : "Save profile"}</SubmitButton>
    </form>
  );
}
