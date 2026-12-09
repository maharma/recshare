"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";

/** A recommendation's photos, side by side: swipe or scroll between them, or use the arrows on larger screens. */
export function PhotoCarousel({ urls }: { urls: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function go(i: number) {
    const el = ref.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  const arrow =
    "absolute top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70 sm:flex";
  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={`Photos, ${index + 1} of ${urls.length}`}
        tabIndex={0}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] focus-visible:outline-none [&::-webkit-scrollbar]:hidden"
      >
        {urls.map((url) => (
          <img key={url} src={url} alt="" className="aspect-[4/3] w-full shrink-0 snap-center bg-soft object-cover" />
        ))}
      </div>
      {index > 0 && (
        <button type="button" onClick={() => go(index - 1)} className={clsx(arrow, "left-3")} aria-label="Previous photo">
          <ChevronLeft size={20} />
        </button>
      )}
      {index < urls.length - 1 && (
        <button type="button" onClick={() => go(index + 1)} className={clsx(arrow, "right-3")} aria-label="Next photo">
          <ChevronRight size={20} />
        </button>
      )}
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
        {urls.map((url, i) => (
          <span key={url} className={clsx("h-1.5 w-1.5 rounded-full shadow", i === index ? "bg-white" : "bg-white/50")} />
        ))}
      </div>
    </div>
  );
}
