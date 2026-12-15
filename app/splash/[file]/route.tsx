import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { SPLASHES, SplashArt } from "@/lib/splashScreens";

// iOS launch screens, rendered once at build time: /splash/1290x2796-light.png and so on (see lib/splashScreens.tsx).
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SPLASHES.map((s) => ({ file: s.file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const splash = SPLASHES.find((s) => s.file === file);
  if (!splash) notFound();
  return new ImageResponse(<SplashArt {...splash} />, {
    width: splash.width,
    height: splash.height,
    headers: { "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
