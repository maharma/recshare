"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { MAX_PHOTO_BYTES, preparePhoto } from "@/lib/photos";
import { MAX_PHOTOS } from "@/lib/types";

const MAX_MB = MAX_PHOTO_BYTES / 1024 / 1024;

/** A photo in the form: one already saved (`url` only), or one just picked (`file` to upload; `url` previews it). */
export type PickedPhoto = { key: string; url: string; file?: Blob };

/** Up to MAX_PHOTOS photos, in order; the first is the cover. Its file input has no name: the form uploads `file`s. */
export function PhotoPicker({
  photos,
  setPhotos,
}: {
  photos: PickedPhoto[];
  setPhotos: React.Dispatch<React.SetStateAction<PickedPhoto[]>>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Previews of picked photos, freed when they're removed or the form goes away.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    const problems: string[] = [];
    const added: PickedPhoto[] = [];
    setError(null);
    setBusy(true);
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith("image/")) {
        problems.push(`${file.name} isn't a photo.`);
        continue;
      }
      const photo = await preparePhoto(file);
      if (photo.size > MAX_PHOTO_BYTES) {
        problems.push(`${file.name} is over ${MAX_MB} MB.`);
        continue;
      }
      const url = URL.createObjectURL(photo);
      previews.current.add(url);
      added.push({ key: url, url, file: photo });
    }
    if (files.length > room) problems.push(`You can add up to ${MAX_PHOTOS} photos.`);
    setBusy(false);
    setError(problems.join(" ") || null);
    setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
  }

  function remove(key: string) {
    setPhotos((current) => current.filter((p) => p.key !== key));
    if (previews.current.delete(key)) URL.revokeObjectURL(key);
    setError(null);
  }

  function makeCover(key: string) {
    setPhotos((current) => [...current.filter((p) => p.key === key), ...current.filter((p) => p.key !== key)]);
  }

  const badge = "absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white";
  return (
    <div>
      <ul className="flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <li key={p.key} className="relative h-24 w-24">
            <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full rounded-xl border border-line bg-soft object-cover" />
            {i === 0
              ? photos.length > 1 && <span className={badge}>Cover</span>
              : (
                  <button
                    type="button"
                    onClick={() => makeCover(p.key)}
                    className={`${badge} hover:bg-black/80`}
                    aria-label={`Make photo ${i + 1} the cover`}
                  >
                    Make cover
                  </button>
                )}
            <button
              type="button"
              onClick={() => remove(p.key)}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-muted shadow-sm hover:text-ink"
            >
              <X size={14} />
            </button>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-soft text-xs text-muted transition hover:border-accent hover:text-accent disabled:cursor-wait"
            >
              {busy ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
              {photos.length ? "Add more" : "Add photos"}
            </button>
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs text-muted">
        {photos.length ? `${photos.length} of ${MAX_PHOTOS} photos` : `Up to ${MAX_PHOTOS} photos`}, max {MAX_MB} MB
        each. {photos.length > 1 ? "The first is the cover." : "Bigger photos are shrunk to fit."}
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        onChange={onPick}
      />
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
