"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Globe, Lock, Star } from "lucide-react";
import clsx from "clsx";
import { saveRecommendation, type FormState } from "@/lib/actions";
import { uploadPhoto } from "@/lib/photos";
import { CATEGORIES, type Author, type Category, type Recommendation } from "@/lib/types";
import { FormMessage } from "./FormMessage";
import { PhotoPicker, type PickedPhoto } from "./PhotoPicker";
import { RecipientPicker } from "./RecipientPicker";
import { SubmitButton } from "./SubmitButton";

const TITLE_HINTS: Record<Category, string> = {
  movie: "e.g. Past Lives",
  show: "e.g. The Bear",
  book: "e.g. Tomorrow, and Tomorrow, and Tomorrow",
  place: "e.g. Lodhi Garden at sunset",
  food: "e.g. Butter chicken at Moti Mahal",
  music: "e.g. Blonde by Frank Ocean",
  event: "e.g. Jaipur Literature Festival",
  other: "What are you recommending?",
};

export function RecForm({
  userId,
  rec,
  friends,
  recentIds = [],
  initialRecipients = [],
}: {
  /** The signed-in author: photos upload into their folder. */
  userId: string;
  rec?: Recommendation;
  friends: Author[];
  /** Friends this person sent recommendations to most recently, newest first. */
  recentIds?: string[];
  initialRecipients?: string[];
}) {
  const [photos, setPhotos] = useState<PickedPhoto[]>(() => (rec?.image_urls ?? []).map((url) => ({ key: url, url })));
  // Photos already uploaded by an earlier try, so saving again after an error doesn't upload them twice.
  const uploaded = useRef(new Map<string, string>());
  const [state, action] = useActionState(async (prev: FormState, formData: FormData) => {
    try {
      const urls = await Promise.all(
        photos.map(async (p) => {
          if (!p.file) return p.url;
          const url = uploaded.current.get(p.key) ?? (await uploadPhoto(userId, p.file));
          uploaded.current.set(p.key, url);
          return url;
        }),
      );
      urls.forEach((url) => formData.append("image_urls", url));
    } catch {
      return { error: "Couldn't upload your photos. Check your connection and try again." };
    }
    return saveRecommendation(prev, formData);
  }, undefined);
  const [recipients, setRecipients] = useState<Set<string>>(() => new Set(initialRecipients));
  const allSelected = friends.length > 0 && friends.every((f) => recipients.has(f.id));
  const [category, setCategory] = useState<Category>(rec?.category ?? "movie");
  const [rating, setRating] = useState<number>(rec?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [isPublic, setIsPublic] = useState(rec?.is_public ?? true);
  const showLocation = category === "place" || category === "food" || category === "event" || !!rec?.location_text;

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
            placeholder={category === "event" ? "Venue, city" : "Neighbourhood, city"}
          />
        </div>
      )}

      <div>
        <span className="label">
          Photos <span className="font-normal text-muted">(optional)</span>
        </span>
        <PhotoPicker photos={photos} setPhotos={setPhotos} />
      </div>

      <fieldset>
        <div className="mb-1.5 flex items-baseline justify-between">
          <legend className="label mb-0">
            Send to friends <span className="font-normal text-muted">(optional)</span>
          </legend>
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
            No friends on Tipster yet. You can still save this and share its link.{" "}
            <Link href="/friends" className="font-medium text-accent">
              Add friends
            </Link>
          </p>
        ) : (
          <>
            <RecipientPicker
              friends={friends}
              recentIds={recentIds}
              selected={recipients}
              onChange={setRecipients}
            />
            <p className="mt-1.5 text-xs text-muted">
              {recipients.size === 0
                ? "You can also send it to friends later."
                : `Sending to ${recipients.size} friend${recipients.size === 1 ? "" : "s"}.`}
            </p>
          </>
        )}
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3.5 transition hover:bg-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40">
        <input
          type="checkbox"
          name="is_public"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
        />
        <span className="text-sm">
          <span className="flex items-center gap-1.5 font-medium">
            {isPublic ? <Globe size={15} /> : <Lock size={15} />} Public: on Explore, and anyone with the link can see it
          </span>
          <span className="mt-0.5 block text-muted">
            {isPublic
              ? "Everyone on Tipster can find it on Explore, and you can share its link anywhere, even with people who aren't on Tipster."
              : "Only you and the friends you send it to can see it."}
          </span>
        </span>
      </label>

      <FormMessage state={state} />

      <SubmitButton
        className="w-full"
        pendingText={rec ? "Saving…" : recipients.size ? "Sending recommendation…" : "Saving…"}
      >
        {rec ? "Save changes" : recipients.size ? "Send recommendation" : "Save recommendation"}
      </SubmitButton>
    </form>
  );
}
