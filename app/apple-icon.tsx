import { ImageResponse } from "next/og";
import { AppIcon } from "@/lib/appIcon";

// iOS home-screen icon. iOS rounds the corners itself, so the tile is square.
// Next.js versions this icon's URL (/apple-icon?<hash>) by hashing THIS file's source only, and it's
// cached for a year, so artwork changes in lib/appIcon.tsx never reach iPhones unless this file
// changes too. Keep this number equal to ICON_VERSION in lib/appIcon.tsx: 2
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<AppIcon size={180} rounded={false} />, size);
}
