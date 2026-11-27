"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Check, Star } from "lucide-react";
import clsx from "clsx";
import { saveRecommendation } from "@/lib/actions";
import { CATEGORIES, type Author, type Category, type Recommendation } from "@/lib/types";
import { displayName } from "@/lib/format";
import { Avatar } from "./Avatar";
import { FormMessage } from "./FormMessage";
import { ImagePicker } from "./ImagePicker";
import { SubmitButton } from "./SubmitButton";

const TITLE_HINTS: Record<Category, string> = {
  movie: "e.g. Past Lives",
  show: "e.g. The Bear",
  book: "e.g. Tomorrow, and Tomorrow, and Tomorrow",
  place: "e.g. Lodhi Garden at sunset",
  food: "e.g. Butter chicken at Moti Mahal",
  music: "e.g. Blonde by Frank Ocean",
  other: "What are you recommending?",
};

export function RecForm({
  rec,
  friends,
  initialRecipients = [],
}: {
  rec?: Recommendation;
  friends: Author[];
  initialRecipients?: string[];
}) {
  const [state, action] = useActionState(saveRecommendation, undefined);
  const [recipients, setRecipients] = useState<Set<string>>(() => new Set(initialRecipients));
  const allSelected = friends.length > 0 && friends.every((f) => recipients.has(f.id));
  const toggle = (id: string) =>
    setRecipients((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const [category, setCategory] = useState<Category>(rec?.category ?? "movie");
  const [rating, setRating] = useState<number>(rec?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const showLocation = category === "place" || category === "food" || !!rec?.location_text;

  return (
    <form action={action} className="space-y-5">
      {rec && <input type="hidden" name="id" value={rec.id} />}

      <fieldset>
        <legend className="label">What kind of thing?</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label
              key={c.value}
              className={clsx(
                "cursor-pointer rounded-full border px-3 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                category === c.value ? "border-accent bg-accent-soft text-ink" : "border-line bg-card hover:bg-soft",
              )}
            >
              <input
                type="radio"
                name="category"
                value={c.value}
                checked={category === c.value}
                onChange={() => setCategory(c.value)}
                className="sr-only"
              />
              <span className="mr-1">{c.emoji}</span>
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input
          id="title"
          name="title"
          className="input"
          required
          maxLength={120}
          defaultValue={rec?.title}
          placeholder={TITLE_HINTS[category]}
        />
      </div>

      <div>
        <label htmlFor="description" className="label">
          Why do you recommend it? <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          className="input min-h-28 resize-y"
          maxLength={2000}
          defaultValue={rec?.description ?? ""}
          placeholder="What made it great, who would love it…"
        />
      </div>

      <fieldset>
        <legend className="label">
          Your rating <span className="font-normal text-muted">(optional)</span>
        </legend>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-0.5 text-accent" onMouseEnter={() => setHover(n)}>
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="peer sr-only"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
              />
              <Star
                size={28}
                className={clsx(
                  "rounded transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40",
                  n <= (hover || rating) ? "fill-current" : "opacity-30",
                )}
              />
            </label>
          ))}
          {rating > 0 && (
            <button type="button" onClick={() => setRating(0)} className="ml-2 text-sm text-muted hover:text-ink">
              Clear
            </button>
          )}
        </div>
        {rating === 0 && <input type="hidden" name="rating" value="" />}
      </fieldset>

      <div>
        <label htmlFor="link_url" className="label">
          Link <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="link_url"
          name="link_url"
          className="input"
          inputMode="url"
          defaultValue={rec?.link_url ?? ""}
          placeholder="IMDb, Goodreads, Google Maps, Spotify…"
        />
      </div>

      {showLocation && (
        <div>
          <label htmlFor="location_text" className="label">
            Where is it? <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="location_text"
            name="location_text"
            className="input"
            maxLength={200}
            defaultValue={rec?.location_text ?? ""}
            placeholder="Neighbourhood, city"
          />
        </div>
      )}

      <div>
        <span className="label">
          Photo <span className="font-normal text-muted">(optional)</span>
        </span>
        <ImagePicker name="image" initialUrl={rec?.image_url} removable={!!rec} />
      </div>

      <fieldset>
        <div className="mb-1.5 flex items-baseline justify-between">
          <legend className="label mb-0">Send to</legend>
          {friends.length > 1 && (
            <button
              type="button"
              onClick={() => setRecipients(allSelected ? new Set() : new Set(friends.map((f) => f.id)))}
              className="text-sm font-medium text-accent"
            >
              {allSelected ? "Clear" : "Select all"}
            </button>
          )}
        </div>
        {friends.length === 0 ? (
          <p className="rounded-xl border border-line bg-soft p-3 text-sm text-muted">
            You need at least one friend to send a recommendation to.{" "}
            <Link href="/friends" className="font-medium text-accent">
              Add friends
            </Link>
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {friends.map((f) => {
                const on = recipients.has(f.id);
                return (
                  <label
                    key={f.id}
                    className={clsx(
                      "flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                      on ? "border-accent bg-accent-soft text-ink" : "border-line bg-card hover:bg-soft",
                    )}
                  >
                    <input
                      type="checkbox"
                      name="recipients"
                      value={f.id}
                      checked={on}
                      onChange={() => toggle(f.id)}
                      className="sr-only"
                    />
                    <Avatar user={f} size="sm" />
                    {displayName(f)}
                    {on && <Check size={14} className="text-accent" />}
                  </label>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-muted">
              {recipients.size === 0
                ? "Only the friends you pick will see this."
                : `Visible to ${recipients.size} friend${recipients.size === 1 ? "" : "s"} you picked.`}
            </p>
          </>
        )}
      </fieldset>

      <FormMessage state={state} />

      <SubmitButton
        className="w-full"
        disabled={friends.length === 0 || recipients.size === 0}
        pendingText={rec ? "Saving…" : "Sending recommendation…"}
      >
        {rec ? "Save changes" : "Send recommendation"}
      </SubmitButton>
    </form>
  );
}
