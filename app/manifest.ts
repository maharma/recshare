import type { MetadataRoute } from "next";
import { iconSrc } from "@/lib/appIcon";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tipster",
    short_name: "Tipster",
    description:
      "Recommend the movies, books and places you love, and see what friends and family recommend to you in one feed. Save the good ones to your watch list and ignore the rest.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf8f5",
    theme_color: "#faf8f5",
    categories: ["social", "lifestyle", "entertainment"],
    icons: [
      { src: iconSrc("192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: iconSrc("512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: iconSrc("maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Itself: lets InstallPrompt ask Chromium whether the app is already installed.
    related_applications: [{ platform: "webapp", url: "https://www.gotipster.app/manifest.webmanifest", id: "/" }],
    shortcuts: [
      { name: "Recommend something", url: "/new", icons: [{ src: iconSrc("192.png"), sizes: "192x192" }] },
      { name: "Watch list", url: "/?v=watch", icons: [{ src: iconSrc("192.png"), sizes: "192x192" }] },
    ],
  };
}
