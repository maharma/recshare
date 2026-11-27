import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "RecShare",
    short_name: "RecShare",
    description: "Share and discover movies, books, places and more, recommended by people you know.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf8f5",
    theme_color: "#faf8f5",
    categories: ["social", "lifestyle", "entertainment"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Recommend something", url: "/new", icons: [{ src: "/icons/192.png", sizes: "192x192" }] },
      { name: "Watch list", url: "/?v=watch", icons: [{ src: "/icons/192.png", sizes: "192x192" }] },
    ],
  };
}
