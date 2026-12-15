/**
 * Splash shown the moment any page starts loading on the server. It sits above the (app) layout, which waits on the
 * session and nav counts before rendering, so without it a first visit shows a blank screen until those finish.
 * Pages inside (app) switch to their own skeleton (app/(app)/loading.tsx) once the layout is ready.
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading Tipster" className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <span className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-accent text-3xl shadow-lg shadow-accent/30">
        ⭐
      </span>
      <span className="text-xl font-bold tracking-tight">Tipster</span>
      <span className="flex gap-1.5" aria-hidden>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </div>
  );
}
