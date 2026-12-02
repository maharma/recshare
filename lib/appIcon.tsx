/**
 * Bump whenever the artwork below changes. Icons are served with a one-year immutable cache (and
 * the service worker keeps them forever), so only a new URL makes devices fetch the new picture.
 * Also bump the matching numbers in app/apple-icon.tsx and public/sw.js.
 */
export const ICON_VERSION = 2;

/** URL of a PWA icon from app/icons/[file]/route.tsx, versioned so caches pick up new artwork. */
export function iconSrc(file: "192.png" | "512.png" | "maskable-512.png") {
  return `/icons/${file}?v=${ICON_VERSION}`;
}

/**
 * The Tipster app icon, drawn for next/og's ImageResponse: an orange tile with a white
 * speech bubble holding an orange star ("a tip from a friend").
 * `inset` shrinks the artwork for maskable icons, whose edges the OS may crop.
 */
export function AppIcon({ size, inset = 0, rounded = true }: { size: number; inset?: number; rounded?: boolean }) {
  const art = size * (1 - inset * 2);
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e8590c",
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <svg width={art * 0.62} height={art * 0.62} viewBox="0 0 24 24">
        {/* speech bubble */}
        <path
          d="M12 2.5c5.5 0 9.5 3.8 9.5 8.5s-4 8.5-9.5 8.5c-1.2 0-2.4-.2-3.4-.5L3.5 21l1.3-4.3C3.4 15.2 2.5 13.2 2.5 11c0-4.7 4-8.5 9.5-8.5z"
          fill="#ffffff"
        />
        {/* star */}
        <path
          d="M12 6.3l1.29 3.42 3.66.17-2.86 2.29.97 3.53L12 13.7l-3.06 2.01.97-3.53-2.86-2.29 3.66-.17z"
          fill="#e8590c"
          stroke="#e8590c"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
