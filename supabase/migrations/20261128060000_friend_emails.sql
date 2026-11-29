-- Emails for friend requests and accepted requests too, not only recommendations (lib/email.ts).

-- The choice now covers all of them. (Grants on the column carry over.)
alter table public.profile_contacts rename column email_recommendations to email_notifications;

-- What has been emailed, for the sending limits. Kept apart from notifications because those are deleted when a
-- request is cancelled or a recommendation is removed, which would let someone reset the limits.
create table public.sent_emails (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.profiles (id) on delete cascade, -- who caused it
  user_id uuid not null references public.profiles (id) on delete cascade,  -- who was emailed
  kind public.notification_kind not null,
  sent_at timestamptz not null default now()
);

create index sent_emails_sent_idx on public.sent_emails (sent_at);
create index sent_emails_actor_idx on public.sent_emails (actor_id, sent_at);

-- Only the server (with the secret key) uses it.
alter table public.sent_emails enable row level security;
revoke all on public.sent_emails from anon, authenticated;
grant select, insert on public.sent_emails to service_role;

insert into public.sent_emails (actor_id, user_id, kind, sent_at)
select actor_id, user_id, kind, emailed_at from public.notifications where emailed_at is not null;

-- The limits were counted from notifications before.
drop index public.notifications_emailed_idx;
