import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

// Keep this in step with what the app actually does: tables in supabase/migrations, lib/email.ts, lib/push.ts, the
// services below. Change UPDATED whenever the policy changes.
const UPDATED = "8 December 2026";

export const metadata: Metadata = {
  title: "Privacy policy · Tipster",
  description: "What Tipster collects, who can see it, the services that handle it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pt-8 pb-20 sm:pt-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

        <section className="mt-8 rounded-2xl bg-accent-soft p-5 sm:p-6">
          <h2 className="font-semibold">The short version</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>We keep what you need to use Tipster: your account, profile, friends and recommendations.</li>
            <li>Your email address and mobile number are never shown to other people.</li>
            <li>
              Recommendations are public by default, so everyone on Tipster can find them on Explore and anyone with the
              link can open them. You can make any of them private.
            </li>
            <li>We don&apos;t sell your data, show ads or use tracking cookies.</li>
            <li>You can ask us to delete your account and everything in it at any time.</li>
          </ul>
        </section>

        <div className="mt-10 space-y-10 leading-relaxed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          <section>
            <h2>Who we are</h2>
            <p>
              Tipster (gotipster.app) is an app for sharing recommendations with friends and family. It&apos;s made by
              M3Power Technology (&ldquo;we&rdquo;, &ldquo;us&rdquo;). This policy explains what we collect when you
              use Tipster, why, and what you can do about it.
            </p>
          </section>

          <section>
            <h2>What we collect</h2>
            <ul>
              <li>
                <strong>Your account.</strong> The email address you sign in with. If you continue with Google, Google
                also shares your name and profile picture with us.
              </li>
              <li>
                <strong>Your profile.</strong> Your display name, and a photo and short bio if you add them. You can
                also add an email address or mobile number so friends can find you.
              </li>
              <li>
                <strong>What you do in Tipster.</strong> The recommendations you make (title, category, rating, notes,
                links, places and photos), who you send them to, your friends and friend requests, your likes, the
                recommendations you save to your watch list or ignore, and your notifications.
              </li>
              <li>
                <strong>Notification settings.</strong> If you turn on phone notifications, your browser gives us an
                address to send them to. We also keep a record of the notification emails we send you.
              </li>
              <li>
                <strong>Feedback.</strong> What you send through the feedback page. If you&apos;re signed in, it&apos;s
                linked to your account. If you&apos;re not, it&apos;s anonymous.
              </li>
              <li>
                <strong>Technical logs.</strong> Like most websites, our hosting provider keeps short-term logs of
                requests to the site, such as IP addresses and browser types, to keep it running and secure.
              </li>
            </ul>
          </section>

          <section>
            <h2>How we use it</h2>
            <p>
              Only to run Tipster: to sign you in, show your feed, deliver what friends send you, let people find and
              add you as a friend, send the notifications and emails you&apos;ve asked for, answer feedback, and keep
              the service secure. We don&apos;t use your data for advertising and we don&apos;t sell it.
            </p>
          </section>

          <section>
            <h2>Who can see what</h2>
            <ul>
              <li>
                <strong>Your profile</strong> (name, photo and bio) can be seen by people who are signed in to Tipster.
              </li>
              <li>
                <strong>Your email address and mobile number</strong> are never shown to anyone. Someone who already
                knows one of them can use it to find your profile and send you a friend request.
              </li>
              <li>
                <strong>Public recommendations</strong>, which is the default, are listed on the Explore page for
                everyone signed in to Tipster, and can be opened by anyone with the link, signed in or not. They show
                your name and photo, and Explore shows how many times each has been opened. Their link previews show
                the title and your name. If someone signed in opens the link, you&apos;ll see that they opened it, and
                it appears in their feed.
              </li>
              <li>
                <strong>Private recommendations</strong> can only be seen by you and the friends you send them to.
              </li>
              <li>
                <strong>Photos</strong> you add to a recommendation are stored at a web address that anyone who has the
                address can open.
              </li>
              <li>
                <strong>Likes</strong> can be seen by others who can see the recommendation. Your watch list and the
                recommendations you ignore are private to you.
              </li>
            </ul>
          </section>

          <section>
            <h2>Services we use</h2>
            <p>These companies handle data for us, only so Tipster can work:</p>
            <ul>
              <li>
                <strong>Supabase</strong> stores the database, your sign-in details and photos, on servers in Japan.
              </li>
              <li>
                <strong>Vercel</strong> hosts the website and runs it on servers in India.
              </li>
              <li>
                <strong>Resend</strong> sends our emails, including sign-in links.
              </li>
              <li>
                <strong>Google</strong>, if you choose to continue with Google.
              </li>
              <li>
                <strong>Your browser&apos;s push service</strong> (for example Apple, Google or Mozilla) delivers phone
                notifications. Their contents are encrypted along the way.
              </li>
            </ul>
            <p>
              We may also share information if the law requires it, or to protect people from harm. If Tipster is ever
              sold or merged, your data would move with it under this policy.
            </p>
          </section>

          <section>
            <h2>Emails and notifications</h2>
            <p>
              We email sign-in links when you ask for them. We also email you when a friend sends you a recommendation,
              sends or accepts a friend request, or when a friend request has been waiting a few days. You can turn
              these emails off on the Notifications page or with the link at the bottom of any of them. Phone notifications are
              off until you turn them on, and you can turn them off any time.
            </p>
          </section>

          <section>
            <h2>Cookies and storage on your device</h2>
            <p>
              We use cookies to keep you signed in, and one that remembers which page to take you back to after you sign
              in. Your browser also stores a few settings for the app on your device, like when you dismissed the
              install prompt, and which public recommendations you&apos;ve opened on it, so each device counts as one
              view. The view count is only a number and doesn&apos;t say who viewed it. We don&apos;t use advertising
              or analytics cookies.
            </p>
          </section>

          <section>
            <h2>Keeping and deleting your data</h2>
            <p>
              We keep your data for as long as you have an account. You can edit or delete your recommendations and
              photos, unfriend people and change your profile at any time.
            </p>
            <p>
              To delete your account, send us a request through{" "}
              <Link href="/feedback" className="font-medium text-accent underline-offset-4 hover:underline">
                Send feedback
              </Link>{" "}
              while you&apos;re signed in, so we know which account it is. We&apos;ll delete your account and everything
              linked to it: your profile, recommendations, photos, friends, likes and notifications. Copies in our
              providers&apos; backups are removed when those backups expire.
            </p>
            <p>
              You can also ask us for a copy of your data, or to correct it, in the same way.
            </p>
          </section>

          <section>
            <h2>Security</h2>
            <p>
              Your data is sent over encrypted connections, and the database only lets each person read what they&apos;re
              allowed to see. No service is perfectly secure, but we work to keep yours safe.
            </p>
          </section>

          <section>
            <h2>Children</h2>
            <p>Tipster isn&apos;t meant for children under 13, and we don&apos;t knowingly collect their data.</p>
          </section>

          <section>
            <h2>Changes to this policy</h2>
            <p>
              If we change this policy, we&apos;ll update this page and the date at the top.
            </p>
          </section>

          <section>
            <h2>Contact us</h2>
            <p>
              Questions about your privacy? Send them through{" "}
              <Link href="/feedback" className="font-medium text-accent underline-offset-4 hover:underline">
                Send feedback
              </Link>
              . Sign in first if you&apos;d like a reply about your account.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
