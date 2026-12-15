import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import { CAPTURE_INSTALL_EVENT } from "@/lib/device";
import { SITE_URL } from "@/lib/site";
import { startupImages } from "@/lib/splashScreens";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const description =
  "Recommend the movies, books and places you love, and see what friends and family recommend to you in one feed. Save the good ones to your watch list and ignore the rest.";

export const metadata: Metadata = {
  // Makes share-preview URLs absolute (opengraph-image.tsx files). SITE_URL lets the dev site preview its own pages.
  metadataBase: new URL(SITE_URL),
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
  // startupImage: iOS launch screens, shown instead of a blank white or black screen until the page paints.
  appleWebApp: { capable: true, title: "Tipster", statusBarStyle: "default", startupImage: startupImages },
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
        {/* Paint the app's background (light or dark) from the first frame, before the stylesheet has loaded, instead
            of the browser's white or black. Keep the colours in step with app/globals.css. */}
        <meta name="color-scheme" content="light dark" />
        <style
          dangerouslySetInnerHTML={{
            __html:
              "html{background:#faf8f5;color:#1c1917}@media(prefers-color-scheme:dark){html{background:#131110;color:#f5f5f4}}",
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: CAPTURE_INSTALL_EVENT }} />
      </head>
      <body className={`${geistSans.variable} antialiased`}>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
