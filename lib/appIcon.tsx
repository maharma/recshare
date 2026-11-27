/**
 * The RecShare app icon, drawn for next/og's ImageResponse: an orange tile with a white
 * speech bubble holding an orange heart ("a recommendation from a friend").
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
        {/* heart */}
        <path
          d="M12 15.3s-4.2-2.5-4.2-5.3c0-1.3 1-2.3 2.3-2.3.8 0 1.5.4 1.9 1 .4-.6 1.1-1 1.9-1 1.3 0 2.3 1 2.3 2.3 0 2.8-4.2 5.3-4.2 5.3z"
          fill="#e8590c"
        />
      </svg>
    </div>
  );
}
