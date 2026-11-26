import type { Profile } from "@/lib/types";
import { displayName } from "@/lib/format";
import { Avatar } from "./Avatar";

export function ProfileHeader({
  profile,
  stats,
  children,
}: {
  profile: Profile;
  stats: { label: string; value: number }[];
  children?: React.ReactNode;
}) {
  return (
    <section className="card p-5">
      <div className="flex items-center gap-4">
        <Avatar user={profile} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold tracking-tight">{displayName(profile)}</h1>
          <div className="mt-1 flex gap-4 text-sm text-muted">
            {stats.map((s) => (
              <span key={s.label}>
                <span className="font-semibold text-ink tabular-nums">{s.value}</span> {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>
      {profile.bio && <p className="mt-4 text-sm whitespace-pre-wrap">{profile.bio}</p>}
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}
