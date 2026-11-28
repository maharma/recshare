import { ImageResponse } from "next/og";
import { AppIcon } from "@/lib/appIcon";

// Link preview shown when a Tipster URL is shared (WhatsApp, Messages, Slack, ...).
export const alt = "Tipster: tips from the people closest to you";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "#faf8f5",
        }}
      >
        <AppIcon size={240} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 112, fontWeight: 700, color: "#1c1917", letterSpacing: -3 }}>Tipster</div>
          <div style={{ fontSize: 44, color: "#78716c", marginTop: 8 }}>Tips from the people closest to you</div>
          <div style={{ fontSize: 34, color: "#e8590c", marginTop: 28 }}>Movies · Books · Places · More</div>
        </div>
      </div>
    ),
    size,
  );
}
