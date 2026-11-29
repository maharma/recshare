-- Emails when a friend sends you a recommendation (lib/email.ts).

-- Set when the server claims a notification to email it, so each one is emailed at most once. Also how
-- the daily cap is counted. Old notifications need no backfill: only very recent ones are ever emailed.
alter table public.notifications add column emailed_at timestamptz;
create index notifications_emailed_idx on public.notifications (emailed_at) where emailed_at is not null;

-- Each person's choice, kept with their private contact details (only the owner can read the row), and the
-- random token in their emails' unsubscribe link, which works without signing in.
alter table public.profile_contacts
  add column email_recommendations boolean not null default true,
  add column unsubscribe_token uuid not null default gen_random_uuid() unique;

-- People can change the choice, but not the token.
grant update (email_recommendations) on public.profile_contacts to authenticated;

-- The sender and the unsubscribe page run on the server as service_role: grant exactly what they use.
grant update (emailed_at) on public.notifications to service_role;
grant select (user_id, email_recommendations, unsubscribe_token) on public.profile_contacts to service_role;
grant update (email_recommendations) on public.profile_contacts to service_role;
