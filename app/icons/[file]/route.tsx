import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { AppIcon } from "@/lib/appIcon";

// PWA icons, rendered once at build time: /icons/192.png, /icons/512.png, /icons/maskable-512.png
const ICONS: Record<string, { size: number; maskable?: boolean }> = {
  "192.png": { size: 192 },
  "512.png": { size: 512 },
  "maskable-512.png": { size: 512, maskable: true },
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const icon = ICONS[(await params).file];
  if (!icon) notFound();
  // Maskable icons fill the whole square (the OS applies its own mask) and keep the artwork in the safe zone.
  return new ImageResponse(
    <AppIcon size={icon.size} inset={icon.maskable ? 0.1 : 0} rounded={!icon.maskable} />,
    { width: icon.size, height: icon.size },
  );
}
