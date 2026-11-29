import Link from "next/link";

export const metadata = { title: "Email settings · Tipster", robots: { index: false } };

/** Where the unsubscribe link in emails leads. Opening it changes nothing, as mail scanners open links too. */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="card w-full max-w-sm space-y-4 p-6 text-center shadow-sm">
        {done === "1" ? (
          <>
            <h1 className="text-lg font-bold tracking-tight">Emails are off</h1>
            <p className="text-sm text-muted">
              We won&apos;t email you about recommendations or friend requests any more. You can turn it back on under
              Notifications.
            </p>
          </>
        ) : done === "0" || !token ? (
          <>
            <h1 className="text-lg font-bold tracking-tight">That link didn&apos;t work</h1>
            <p className="text-sm text-muted">You can turn these emails off in Tipster, under Notifications.</p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold tracking-tight">Stop these emails?</h1>
            <p className="text-sm text-muted">
              We&apos;ll stop emailing you about recommendations and friend requests. You&apos;ll still see them in Tipster,
              and sign-in emails still work.
            </p>
            <form method="post" action={`/email/unsubscribe/confirm?token=${encodeURIComponent(token)}`}>
              <button type="submit" className="btn-primary w-full">
                Stop emails
              </button>
            </form>
          </>
        )}
        <Link href="/" className="block text-sm font-medium text-accent">
          Open Tipster
        </Link>
      </div>
    </main>
  );
}
