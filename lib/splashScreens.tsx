import { AppIcon } from "@/lib/appIcon";

/**
 * iOS launch screens ("apple-touch-startup-image"). An installed web app on iPhone/iPad shows a plain white (or black)
 * screen from launch until the page first paints, unless it has a startup image whose size exactly matches the
 * device's screen. These are drawn by app/splash/[file]/route.tsx at build time, one per screen size and colour scheme.
 *
 * iOS saves the images when the app is added to the home screen, so changes reach a phone only after re-adding it.
 * Bump SPLASH_VERSION when the artwork changes (it's cached for a year).
 */
const SPLASH_VERSION = 1;

/** Portrait screen sizes in CSS pixels, with their pixel ratio. Add new iPhone/iPad sizes here. */
const SCREENS: [width: number, height: number, ratio: number][] = [
  // iPhones
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [430, 932, 3], // 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  [420, 912, 3], // Air
  [428, 926, 3], // 12/13 Pro Max, 14 Plus
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16
  [390, 844, 3], // 12, 13, 14, 16e
  [375, 812, 3], // X, XS, 11 Pro, 12/13 mini
  [414, 736, 3], // 6/7/8 Plus
  [375, 667, 2], // 6/7/8, SE (2nd/3rd)
  [320, 568, 2], // SE (1st)
  // iPads
  [1032, 1376, 2], // Pro 13" (M4)
  [1024, 1366, 2], // Pro 12.9"
  [834, 1210, 2], // Pro 11" (M4)
  [834, 1194, 2], // Pro 11"
  [820, 1180, 2], // Air, 10th gen
  [834, 1112, 2], // Air 3rd gen, Pro 10.5"
  [810, 1080, 2], // 7th-9th gen
  [768, 1024, 2], // mini, older iPads
  [744, 1133, 2], // mini 6th gen
];

const SCHEMES = {
  light: { bg: "#faf8f5", ink: "#1c1917" },
  dark: { bg: "#131110", ink: "#f5f5f4" },
} as const;
type Scheme = keyof typeof SCHEMES;

type Splash = { file: string; width: number; height: number; media: string; scheme: Scheme };

/** Every image, in pixels: portrait for all devices, plus landscape for iPads (iPhone app is portrait-only). */
export const SPLASHES: Splash[] = SCREENS.flatMap(([w, h, ratio]) => {
  const orientations: ("portrait" | "landscape")[] = w >= 744 ? ["portrait", "landscape"] : ["portrait"];
  return orientations.flatMap((orientation) =>
    (Object.keys(SCHEMES) as Scheme[]).map((scheme) => {
      const [pw, ph] = orientation === "portrait" ? [w * ratio, h * ratio] : [h * ratio, w * ratio];
      return {
        file: `${pw}x${ph}-${scheme}.png`,
        width: pw,
        height: ph,
        scheme,
        media:
          `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) ` +
          `and (orientation: ${orientation}) and (prefers-color-scheme: ${scheme})`,
      };
    }),
  );
});

/** For the root layout's metadata.appleWebApp.startupImage. */
export const startupImages = SPLASHES.map((s) => ({ url: `/splash/${s.file}?v=${SPLASH_VERSION}`, media: s.media }));

/** The launch screen: the app icon and name in the middle, matching app/loading.tsx and the service-worker splash. */
export function SplashArt({ width, height, scheme }: Splash) {
  const { bg, ink } = SCHEMES[scheme];
  const unit = Math.min(width, height) / 100; // scale with the screen
  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: bg,
      }}
    >
      <AppIcon size={Math.round(unit * 22)} />
      <div style={{ marginTop: unit * 5, fontSize: unit * 7, fontWeight: 700, letterSpacing: "-0.025em", color: ink }}>
        Tipster
      </div>
    </div>
  );
}
