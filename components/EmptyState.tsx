export function EmptyState({ emoji, title, children }: { emoji: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="card px-6 py-12 text-center">
      <div className="mb-3 text-4xl">{emoji}</div>
      <h2 className="font-semibold">{title}</h2>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}
