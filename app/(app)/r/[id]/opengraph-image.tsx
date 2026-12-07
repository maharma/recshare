import { ImageResponse } from "next/og";
import { AppIcon } from "@/lib/appIcon";
import { getPublicRec } from "@/lib/queries";
import { displayName } from "@/lib/format";
import { categoryMeta } from "@/lib/types";

// Link preview for a shared recommendation. Private ones get the plain Tipster card, so nothing leaks.
export const alt = "A recommendation on Tipster";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAR = "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z";

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

export default async function Image({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = await params;
  const rec = UUID.test(id) ? await getPublicRec(id) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 88px",
          background: "#faf8f5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <AppIcon size={88} />
          <div style={{ fontSize: 48, fontWeight: 700, color: "#1c1917", letterSpacing: -1 }}>Tipster</div>
        </div>

        {rec ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, color: "#e8590c" }}>{categoryMeta(rec.category).label}</div>
            <div
              style={{ fontSize: rec.title.length > 40 ? 64 : 84, fontWeight: 700, color: "#1c1917", lineHeight: 1.1, marginTop: 12 }}
            >
              {clip(rec.title, 90)}
            </div>
            {rec.rating ? (
              <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <svg key={n} width={44} height={44} viewBox="0 0 24 24">
                    <path d={STAR} fill={n <= rec.rating! ? "#e8590c" : "#e7e5e4"} />
                  </svg>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ fontSize: 56, color: "#1c1917" }}>Tips from the people closest to you</div>
        )}

        <div style={{ fontSize: 34, color: "#78716c" }}>
          {rec ? `Recommended by ${clip(displayName(rec.author), 40)}` : "Movies · Books · Places · More"}
        </div>
      </div>
    ),
    size,
  );
}
