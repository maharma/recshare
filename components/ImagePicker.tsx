"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import clsx from "clsx";

/**
 * File input with a preview. When `removable` and an existing image is cleared,
 * submits `remove_image=on` so the server can drop it.
 */
export function ImagePicker({
  name,
  initialUrl,
  removable = false,
  round = false,
  label = "Add a photo",
  suggested,
}: {
  name: string;
  initialUrl?: string | null;
  removable?: boolean;
  round?: boolean;
  label?: string;
  /**
   * An image offered automatically (e.g. a book cover), submitted as the field `name` = `value`. It shows
   * unless there's a chosen file, or an existing image that `replacesInitial` doesn't allow replacing.
   */
  suggested?: { url: string; name: string; value: string; replacesInitial: boolean; onClear: () => void };
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showSuggested =
    !!suggested && !preview?.startsWith("blob:") && (!preview || suggested.replacesInitial);
  const shown = showSuggested ? suggested.url : preview;

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
    setRemoved(false);
  }

  function clear() {
    if (showSuggested) return suggested.onClear();
    if (inputRef.current) inputRef.current.value = "";
    setPreview(null);
    setRemoved(true);
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={clsx(
            "relative flex shrink-0 items-center justify-center overflow-hidden border border-dashed border-line bg-soft text-muted transition hover:border-accent hover:text-accent",
            round ? "h-20 w-20 rounded-full" : "h-24 w-24 rounded-xl",
          )}
          aria-label={shown ? "Change photo" : label}
        >
          {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={22} />}
        </button>
        <div className="text-sm">
          <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-accent">
            {shown ? "Change photo" : label}
          </button>
          {shown && (showSuggested || removable || shown.startsWith("blob:")) && (
            <button type="button" onClick={clear} className="ml-3 inline-flex items-center gap-1 text-muted hover:text-ink">
              <X size={14} /> Remove
            </button>
          )}
          <p className="mt-0.5 text-xs text-muted">JPG, PNG, WebP or GIF, up to 5 MB</p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        onChange={onChange}
      />
      {showSuggested && <input type="hidden" name={suggested.name} value={suggested.value} />}
      {removable && removed && initialUrl && <input type="hidden" name="remove_image" value="on" />}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
