import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="max-w-sm text-center">
        <div className="mb-3 text-4xl">🧭</div>
        <h1 className="text-xl font-bold">Nothing here</h1>
        <p className="mt-2 text-sm text-muted">
          This page doesn&apos;t exist, or it belongs to someone you&apos;re not friends with yet.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Back to your feed
        </Link>
      </div>
    </main>
  );
}
