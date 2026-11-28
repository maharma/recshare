-- Web Push: the devices each person turned notifications on for, and which notifications have been pushed.
-- Only the server (with the secret key) reads or writes subscriptions: there are no policies or grants for
-- signed-in users, so nobody can list another person's devices.

create table public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- Set when the server claims a notification to push it, so each one is pushed at most once.
alter table public.notifications add column pushed_at timestamptz;
-- Notifications from before push existed are never pushed.
update public.notifications set pushed_at = now() where pushed_at is null;
