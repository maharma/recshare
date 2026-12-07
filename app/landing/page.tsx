import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  ChevronDown,
  Heart,
  Inbox,
  Link2,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Smartphone,
} from "lucide-react";
import { AppIcon, iconSrc } from "@/lib/appIcon";
import { CATEGORIES } from "@/lib/types";
import { SITE_URL } from "@/lib/site";
import { Stars } from "@/components/Stars";

// The home page for signed-out visitors: the middleware shows it at "/" (signed-in people get their feed there).

const TITLE = "Tipster: share recommendations with friends and family";
const DESCRIPTION =
  "A free app for sharing recommendations with friends and family. Every movie, show, book and place your people recommend, in one feed with a watch list.";

// The site-wide preview image (app/opengraph-image.tsx). Named here because setting openGraph on a page replaces the
// one from the root, image included.
const PREVIEW_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Tipster: tips from the people closest to you",
};

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Tipster",
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    images: [PREVIEW_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [PREVIEW_IMAGE] },
};

const PLURAL: Record<string, string> = {
  movie: "Movies",
  show: "TV shows",
  book: "Books",
  place: "Places",
  food: "Food",
  music: "Music",
  event: "Events",
  other: "Anything else",
};

const STEPS = [
  {
    icon: Plus,
    title: "Recommend it",
    text: "Add a movie, show, book, place or anything else in seconds. Give it a rating, a note, a link or a photo.",
  },
  {
    icon: Send,
    title: "Send it or share the link",
    text: "Pick friends on Tipster, or share the link on WhatsApp, Messages or anywhere else. Anyone can open it, no account needed.",
  },
  {
    icon: Bookmark,
    title: "Keep the good ones",
    text: "What friends send you lands in one feed. Save picks to your watch list and ignore the rest.",
  },
];

const FEATURES = [
  {
    icon: Inbox,
    title: "One feed for every tip",
    text: "Everything friends and family send you, in one place and filtered by category. No more scrolling back through chats.",
  },
  {
    icon: Bookmark,
    title: "Your watch list",
    text: "Save what you want to try and ignore what you don't, so your feed stays tidy.",
  },
  {
    icon: Link2,
    title: "Share anywhere",
    text: "Every recommendation has its own link, with a preview that looks good in WhatsApp, Messages and social posts.",
  },
  {
    icon: Lock,
    title: "Public or private",
    text: "Share a recommendation with a link, or keep it private to the friends you pick. You can change it any time.",
  },
  {
    icon: Bell,
    title: "Never miss a tip",
    text: "Get told when a friend sends you something: in the app, on your phone or by email.",
  },
  {
    icon: Smartphone,
    title: "Works on any phone",
    text: "Add Tipster to your home screen and it works like an app. There's nothing to download from an app store.",
  },
];

const FAQ = [
  {
    q: "What is Tipster?",
    a: "Tipster is a free app for sharing recommendations with friends and family: movies, TV shows, books, places, food, music and events. Everything your people recommend to you shows up in one feed, so good tips don't get lost in group chats.",
  },
  {
    q: "Is Tipster free?",
    a: "Yes. Tipster is free to use.",
  },
  {
    q: "Do my friends need Tipster to see what I recommend?",
    a: "No. Share a recommendation's link and anyone can open it, signed in or not. They only need an account to like it, save it to their watch list or send it on.",
  },
  {
    q: "Who can see my recommendations?",
    a: "New recommendations are public, so anyone with the link can open them. You can make any recommendation private, and then only the friends you send it to can see it.",
  },
  {
    q: "How do I install Tipster on my phone?",
    a: "Open gotipster.app in your phone's browser and add it to your home screen: on iPhone tap Share, then Add to Home Screen; on Android tap Install app. It opens like any other app and can send you notifications.",
  },
  {
    q: "How do I sign up?",
    a: "Continue with Google, or enter your email address and we'll send you a sign-in link. There's no password to remember.",
  },
];

/** What search engines and AI assistants read about the site: the app, who makes it, and the FAQ above. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "Tipster",
      alternateName: ["Tipster app", "gotipster.app"],
      description: DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Tipster",
      legalName: "M3Power Technology",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}${iconSrc("512.png")}`,
    },
    {
      "@type": "WebApplication",
      name: "Tipster",
      url: `${SITE_URL}/`,
      description: DESCRIPTION,
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "Web, iOS, Android",
      browserRequirements: "Requires a modern web browser",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // "<" escaped so text can't close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />

      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <AppIcon size={32} />
          Tipster
        </Link>
        <Link href="/login" className="btn-ghost py-2">
          Sign in
        </Link>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent-soft),transparent)]"
          />
          <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 pt-10 pb-16 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-24">
            <div className="text-center lg:text-left">
              <p className="mb-4 inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">
                Tips from the people closest to you
              </p>
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
                Share recommendations with friends and family
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-muted lg:mx-0">
                Tipster keeps every movie, show, book and place your people recommend in one feed, so the good tips
                stop getting lost in group chats.
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link href="/login" className="btn-primary px-6 py-3 text-base">
                  Get started. It&apos;s free <ArrowRight size={18} aria-hidden />
                </Link>
                <a href="#how-it-works" className="btn-ghost px-6 py-3 text-base">
                  How it works
                </a>
              </div>
              <p className="mt-4 text-sm text-muted">
                Continue with Google or an email link. No password.{" "}
                <Link href="/login" className="font-medium text-ink underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>

            <FeedPreview />
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-4 border-y border-line bg-card">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight">How Tipster works</h2>
            <ol className="mt-10 grid gap-6 sm:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="rounded-2xl bg-soft p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-ink">
                      <Icon size={20} aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-muted">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1.5 text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Categories */}
        <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight">Every kind of tip</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            From the show everyone&apos;s talking about to the little restaurant only locals know.
          </p>
          <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2.5">
            {CATEGORIES.map((c) => (
              <li key={c.value} className="card px-4 py-2.5 font-medium">
                <span aria-hidden>{c.emoji}</span> {PLURAL[c.value] ?? c.label}
              </li>
            ))}
          </ul>
        </section>

        {/* Features */}
        <section className="border-t border-line bg-card">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Better than a group chat</h2>
              <p className="mt-3 text-muted">
                Tips from friends are the ones you actually follow. Tipster makes sure you can find them again.
              </p>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon size={20} aria-hidden />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight">Questions</h2>
            <div className="mt-8 space-y-3">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group card px-5 py-4 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <ChevronDown
                      size={18}
                      aria-hidden
                      className="shrink-0 text-muted transition group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-2 text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="px-4 pb-16 sm:pb-20">
          <div className="mx-auto max-w-5xl rounded-3xl bg-accent px-6 py-12 text-center text-accent-ink sm:py-16">
            <h2 className="text-3xl font-bold tracking-tight text-balance">
              Your friends have great taste. Start keeping track.
            </h2>
            <p className="mx-auto mt-3 max-w-lg opacity-90">
              Make an account in seconds, add your friends and send your first recommendation.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-card px-6 py-3 font-semibold text-ink transition hover:bg-soft"
            >
              Get started. It&apos;s free <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:justify-between">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <AppIcon size={22} />
            Tipster
          </span>
          <p>© {new Date().getFullYear()} M3Power Technology. All rights reserved.</p>
          <nav aria-label="Footer" className="flex items-center gap-5 font-medium text-ink">
            <Link href="/feedback" className="flex items-center gap-1.5 hover:underline">
              <MessageSquare size={15} aria-hidden /> Send feedback
            </Link>
            <Link href="/login" className="hover:underline">
              Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}

/** A picture of the feed, drawn with the app's own styles. Decorative: the examples aren't real people. */
function FeedPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none">
      <div className="card space-y-3 bg-bg p-3 shadow-xl shadow-black/5 sm:p-4">
        <div className="flex gap-1.5 overflow-hidden text-xs font-medium">
          <span className="rounded-full bg-ink px-3 py-1.5 text-bg">All</span>
          <span className="rounded-full border border-line bg-card px-3 py-1.5">🎬 Movies</span>
          <span className="rounded-full border border-line bg-card px-3 py-1.5">📚 Books</span>
          <span className="rounded-full border border-line bg-card px-3 py-1.5">📍 Places</span>
        </div>
        <SampleCard
          from="Priya"
          initial="P"
          when="2h"
          emoji="🎬"
          category="Movie"
          title="Past Lives"
          rating={5}
          note="Quiet, gorgeous, and it stays with you for days. Watch it with someone you love."
          likes={4}
          saved
        />
        <SampleCard
          from="Mum"
          initial="M"
          when="1d"
          emoji="📚"
          category="Book"
          title="Project Hail Mary"
          rating={5}
          note="Couldn't put it down. You'll love the ending."
          likes={2}
        />
        <SampleCard
          from="Sam"
          initial="S"
          when="3d"
          emoji="📍"
          category="Place"
          title="Bondi to Coogee coastal walk"
          rating={4}
          note="Go early and bring your swimmers. Coffee at the end."
          place="Sydney"
          likes={6}
        />
      </div>
    </div>
  );
}

function SampleCard(props: {
  from: string;
  initial: string;
  when: string;
  emoji: string;
  category: string;
  title: string;
  rating: number;
  note: string;
  likes: number;
  place?: string;
  saved?: boolean;
}) {
  return (
    <div className="card p-4 text-left">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
          {props.initial}
        </span>
        <span className="text-sm font-medium">{props.from}</span>
        <span className="ml-auto text-xs text-muted">{props.when}</span>
      </div>
      <p className="mt-3 mb-1 text-xs font-medium text-muted">
        {props.emoji} {props.category}
      </p>
      <p className="leading-snug font-semibold">{props.title}</p>
      <div className="mt-1">
        <Stars rating={props.rating} size={13} />
      </div>
      <p className="mt-1.5 text-sm text-muted">{props.note}</p>
      <div className="mt-3 flex items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1">
          <Heart size={14} /> {props.likes}
        </span>
        <span className={props.saved ? "flex items-center gap-1 font-medium text-accent" : "flex items-center gap-1"}>
          <Bookmark size={14} className={props.saved ? "fill-current" : undefined} /> {props.saved ? "Saved" : "Save"}
        </span>
        {props.place && (
          <span className="flex items-center gap-1">
            <MapPin size={13} /> {props.place}
          </span>
        )}
      </div>
    </div>
  );
}
