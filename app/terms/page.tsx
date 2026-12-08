import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

// Keep this in step with what the app actually does and with app/privacy/page.tsx. Change UPDATED whenever the terms
// change.
const UPDATED = "8 December 2026";

const LINK = "font-medium text-accent underline-offset-4 hover:underline";

export const metadata: Metadata = {
  title: "Terms of service · Tipster",
  description: "The rules for using Tipster: who can use it, what you can post, what you own and what we're responsible for.",
  alternates: { canonical: "/terms" },
};

function FeedbackLink() {
  return (
    <Link href="/feedback" className={LINK}>
      Send feedback
    </Link>
  );
}

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pt-8 pb-20 sm:pt-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Terms of service</h1>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

        <p className="mt-6 leading-relaxed">
          These terms are the agreement between you and M3Power Technology (&ldquo;we&rdquo;, &ldquo;us&rdquo;) for
          using Tipster (gotipster.app). By creating an account or using Tipster, you agree to them. Our{" "}
          <Link href="/privacy" className={LINK}>
            privacy policy
          </Link>{" "}
          explains how we handle your data.
        </p>

        <section className="mt-8 rounded-2xl bg-accent-soft p-5 sm:p-6">
          <h2 className="font-semibold">The short version</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Tipster is free to use.</li>
            <li>You own what you post. You let us show it to the people you choose, so Tipster can work.</li>
            <li>Be kind, and only post what you have the right to share.</li>
            <li>Recommendations are people&apos;s personal opinions, not professional advice.</li>
            <li>We may remove content or close accounts that break these terms.</li>
          </ul>
        </section>

        <div className="mt-10 space-y-10 leading-relaxed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          <section>
            <h2>Who can use Tipster</h2>
            <p>
              You must be at least 13 years old. If you&apos;re under the age of adulthood where you live, you need a
              parent or guardian&apos;s permission. Use your own account, and don&apos;t pretend to be someone else.
            </p>
          </section>

          <section>
            <h2>Your account</h2>
            <p>
              You sign in with a link we email you or with your Google account, so keep that email account secure.
              You&apos;re responsible for what happens in your Tipster account. If you think someone else has got into
              it, tell us through <FeedbackLink />.
            </p>
          </section>

          <section>
            <h2>Your content</h2>
            <p>
              Your recommendations, notes, ratings, links, photos and profile belong to you. By posting them, you give
              us permission to store, copy and show them, worldwide and free of charge, only as needed to run
              Tipster. That covers showing them to the friends you send them to and in link previews, emails and
              notifications. For public recommendations, it also covers listing them on Explore for everyone signed in to
              Tipster, and anyone who has the link. This permission ends
              when you delete the content or your account. Copies in our providers&apos; backups are removed when
              those backups expire.
            </p>
            <p>
              Recommendations are public by default, so everyone on Tipster can find them on Explore, and anyone with
              the link can open them and pass the link on. Make a
              recommendation private if you only want the friends you send it to to see it.
            </p>
            <p>
              You&apos;re responsible for what you post. Only post photos and other content that you made or have
              permission to use.
            </p>
          </section>

          <section>
            <h2>Things you must not do</h2>
            <ul>
              <li>Break the law, or help anyone else break it.</li>
              <li>Harass, bully, threaten or impersonate anyone.</li>
              <li>
                Post content that is hateful, violent or sexually explicit, or that exploits or endangers children.
              </li>
              <li>Post someone else&apos;s private information, or content you don&apos;t have the right to share.</li>
              <li>Send spam or unwanted advertising, or create fake or automated accounts.</li>
              <li>Share links to scams, phishing or harmful software.</li>
              <li>Try to get into other people&apos;s accounts or data, or get around our security.</li>
              <li>Scrape Tipster, overload it, or interfere with how it works.</li>
            </ul>
          </section>

          <section>
            <h2>Recommendations from other people</h2>
            <p>
              Recommendations are the personal opinions of the people who share them. We don&apos;t check them or
              endorse them, and they aren&apos;t professional advice. Links in recommendations lead to other websites,
              apps and places that we don&apos;t control, so use your own judgement before you visit, book or buy
              anything.
            </p>
          </section>

          <section>
            <h2>Reporting a problem</h2>
            <p>
              If you see something on Tipster that breaks these terms or uses your work without permission, tell us
              through <FeedbackLink />. Include the link to the recommendation or profile. We&apos;ll look into it and
              may remove the content.
            </p>
          </section>

          <section>
            <h2>Removing content and closing accounts</h2>
            <p>
              You can stop using Tipster at any time, and ask us to delete your account as described in our{" "}
              <Link href="/privacy" className={LINK}>
                privacy policy
              </Link>
              .
            </p>
            <p>
              We may remove content, or limit, suspend or close an account, if it breaks these terms, puts other people
              at risk, or if the law requires it. When it&apos;s reasonable, we&apos;ll tell you why.
            </p>
          </section>

          <section>
            <h2>Our part</h2>
            <p>
              The Tipster name, logo and app belong to M3Power Technology. These terms don&apos;t give you any rights to
              them, except to use the app as intended. If you send us feedback or ideas, we may use them without owing
              you anything.
            </p>
            <p>
              Tipster is free. We may add, change or remove features, and we may stop running Tipster. If we do, we&apos;ll
              try to give you reasonable notice so you can ask for a copy of your data. If we ever charge for something,
              we&apos;ll tell you first, and you won&apos;t pay anything unless you agree to.
            </p>
          </section>

          <section>
            <h2>No guarantees</h2>
            <p>
              We work to keep Tipster running and secure, but it&apos;s provided &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo;. We can&apos;t promise it will always be available or free of errors, or that content will
              never be lost. To the extent the law allows, we make no other promises about it.
            </p>
          </section>

          <section>
            <h2>Limits on our liability</h2>
            <p>
              To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for lost
              data, profits or goodwill, that come from using Tipster or from content other people post. Nothing in these
              terms limits any liability that the law doesn&apos;t allow to be limited, or takes away your rights as a
              consumer where you live.
            </p>
          </section>

          <section>
            <h2>Changes to these terms</h2>
            <p>
              If we change these terms, we&apos;ll update this page and the date at the top. If a change is significant,
              we&apos;ll let you know in the app or by email before it takes effect. If you keep using Tipster after a
              change, you&apos;re agreeing to the updated terms.
            </p>
          </section>

          <section>
            <h2>Contact us</h2>
            <p>
              Questions about these terms? Send them through <FeedbackLink />. Sign in first if you&apos;d like a reply.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
