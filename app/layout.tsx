import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { InstallPrompt } from "@/components/InstallPrompt";
import { ServiceWorker } from "@/components/ServiceWorker";
import { CAPTURE_INSTALL_EVENT } from "@/lib/device";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const description =
  "Recommend the movies, books and places you love, and see what friends and family recommend to you in one feed. Save the good ones to your watch list and ignore the rest.";

export const metadata: Metadata = {
  // Makes share-preview URLs absolute (opengraph-image.tsx files). SITE_URL lets the dev site preview its own pages.
  metadataBase: new URL(process.env.SITE_URL?.trim() || "https://www.gotipster.app"),
  title: "Tipster: tips from the people closest to you",
  description,
  openGraph: {
    type: "website",
    siteName: "Tipster",
    title: "Tipster: tips from the people closest to you",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  applicationName: "Tipster",
  appleWebApp: { capable: true, title: "Tipster", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#131110" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: CAPTURE_INSTALL_EVENT }} />
      </head>
      <body className={`${geistSans.variable} antialiased`}>
        {children}
        <ServiceWorker />
        <InstallPrompt />
      </body>
    </html>
  );
}
