"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import clsx from "clsx";
import { saveRecommendation } from "@/lib/actions";
import { bookUrl, coverUrl, isBookUrl, isCoverUrl } from "@/lib/books";
import { isPlaceCategory } from "@/lib/places";
import { CATEGORIES, type Author, type Category, type Recommendation } from "@/lib/types";
import { FormMessage } from "./FormMessage";
import { ImagePicker } from "./ImagePicker";
import { PlacePin, placeQuery, type Pin } from "./PlacePin";
import { RecipientPicker } from "./RecipientPicker";
import { SubmitButton } from "./SubmitButton";
import { TitleInput } from "./TitleInput";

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
  recentIds = [],
  initialRecipients = [],
  placesEnabled = false,
}: {
  rec?: Recommendation;
  friends: Author[];
  /** Friends this person sent recommendations to most recently, newest first. */
  recentIds?: string[];
  initialRecipients?: string[];
  /** Whether the server can search Google Places. */
  placesEnabled?: boolean;
}) {
  const [state, action] = useActionState(saveRecommendation, undefined);
  const [recipients, setRecipients] = useState<Set<string>>(() => new Set(initialRecipients));
  const allSelected = friends.length > 0 && friends.every((f) => recipients.has(f.id));
  const [category, setCategory] = useState<Category>(rec?.category ?? "movie");
  const [title, setTitle] = useState(rec?.title ?? "");
  const [link, setLink] = useState(rec?.link_url ?? "");
  const [location, setLocation] = useState(rec?.location_text ?? "");
  const [coverId, setCoverId] = useState<number | null>(null);
  const [pin, setPin] = useState<Pin | null>(rec?.place_id ? { placeId: rec.place_id } : null);
  const [rating, setRating] = useState<number>(rec?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const showLocation = isPlaceCategory(category) || !!rec?.location_text;

  function changeCategory(next: Category) {
    setCategory(next);
    if (next !== "book") {
      // What picking a book filled in no longer applies.
      setCoverId(null);
      setLink((l) => (isBookUrl(l) ? "" : l));
    }
  }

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
                onChange={() => changeCategory(c.value)}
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
        <TitleInput
          suggestBooks={category === "book"}
          value={title}
          onChange={setTitle}
          onPickBook={(b) => {
            setCoverId(b.coverId);
            setLink((l) => (!l || isBookUrl(l) ? bookUrl(b.key) : l)); // keep a link they typed
          }}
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
          value={link}
          onChange={(e) => setLink(e.target.value)}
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
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Neighbourhood, city"
          />
        </div>
      )}

      {isPlaceCategory(category) && (
        <PlacePin
          title={title}
          location={location}
          initialQuery={placeQuery(rec?.title ?? "", rec?.location_text ?? "")}
          canSearch={placesEnabled}
          pin={pin}
          onChange={setPin}
        />
      )}

      <div>
        <span className="label">
          Photo <span className="font-normal text-muted">(optional)</span>
        </span>
        <ImagePicker
          name="image"
          initialUrl={rec?.image_url}
          removable={!!rec}
          suggested={
            coverId
              ? {
                  url: coverUrl(coverId, "M"),
                  name: "cover_id",
                  value: String(coverId),
                  replacesInitial: isCoverUrl(rec?.image_url),
                  onClear: () => setCoverId(null),
                }
              : undefined
          }
        />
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
            <RecipientPicker
              friends={friends}
              recentIds={recentIds}
              selected={recipients}
              onChange={setRecipients}
            />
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
