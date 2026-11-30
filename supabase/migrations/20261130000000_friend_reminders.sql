-- Reminder emails about friend requests that have waited a few days for an answer. A daily job sends them
-- (app/api/cron/friend-reminders, lib/email.ts).

-- Nobody causes a reminder directly, so it's logged with no actor.
alter table public.sent_emails alter column actor_id drop not null;
comment on column public.sent_emails.actor_id is 'Who caused the email, or null for a friend request reminder';

-- For "when was this person last reminded".
create index sent_emails_reminders_idx on public.sent_emails (user_id, sent_at) where actor_id is null;

-- Which requests have had their reminder. Kept by pair of people rather than on the friendship, which is deleted when
-- a request is cancelled: otherwise cancelling and asking again would get someone reminded over and over.
create table public.friend_reminders (
  addressee_id uuid not null references public.profiles (id) on delete cascade, -- who was reminded
  requester_id uuid not null references public.profiles (id) on delete cascade, -- about whom
  sent_email_id bigint not null references public.sent_emails (id) on delete cascade,
  primary key (addressee_id, requester_id)
);

create index friend_reminders_requester_idx on public.friend_reminders (requester_id);
create index friend_reminders_email_idx on public.friend_reminders (sent_email_id);

-- Only the function below uses it.
alter table public.friend_reminders enable row level security;
revoke all on public.friend_reminders from anon, authenticated, service_role;

-- Picks who to remind now and logs it, all at once, so running it twice never reminds anyone twice. Each person gets
-- one email about all their waiting requests. `daily_limit` is the most emails of any kind in 24 hours.
create or replace function public.claim_friend_reminders(daily_limit int)
returns table (sent_email_id bigint, email text, unsubscribe_token uuid, requester_names text[])
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_left int;
begin
  -- One run at a time: two at once could each use up the limits.
  perform pg_advisory_xact_lock(hashtext('claim_friend_reminders'));

  -- Reminders get at most half of the limit, to leave room for emails about what's happening now. They're counted over
  -- 20 hours because daily runs can be a little less than a day apart.
  select least(
    daily_limit - count(*),
    daily_limit / 2 - count(*) filter (where s.actor_id is null and s.sent_at > now() - interval '20 hours')
  )
  into v_left
  from public.sent_emails s
  where s.sent_at > now() - interval '24 hours';
  if v_left is null or v_left <= 0 then
    return;
  end if;

  return query
  with due as (
    select f.addressee_id, f.requester_id, f.created_at
    from public.friendships f
    where f.status = 'pending'
      and f.created_at <= now() - interval '3 days'
      and f.created_at > now() - interval '30 days' -- too old to bring up
      and not exists (
        select 1 from public.friend_reminders r
        where r.addressee_id = f.addressee_id and r.requester_id = f.requester_id
      )
  ),
  -- Who wants emails, and the address they sign in with. Not profile_contacts.email: people who sign in by phone can
  -- type any address there, and it might be someone else's.
  people as (
    select d.addressee_id, u.email::text as address, c.unsubscribe_token as token
    from (select due.addressee_id, min(due.created_at) as oldest from due group by due.addressee_id) d
    join public.profile_contacts c on c.user_id = d.addressee_id and c.email_notifications
    join auth.users u on u.id = d.addressee_id and u.email <> '' and u.email_confirmed_at is not null
    where not exists ( -- at most one reminder a week
      select 1 from public.sent_emails s
      where s.user_id = d.addressee_id and s.actor_id is null and s.sent_at > now() - interval '7 days'
    )
    order by d.oldest
    limit v_left
  ),
  logged as (
    insert into public.sent_emails (actor_id, user_id, kind)
    select null, p.addressee_id, 'friend_request' from people p
    returning id, user_id
  ),
  claimed as (
    insert into public.friend_reminders (addressee_id, requester_id, sent_email_id)
    select d.addressee_id, d.requester_id, l.id
    from due d
    join logged l on l.user_id = d.addressee_id
    returning addressee_id, requester_id
  )
  select l.id, p.address, p.token, array_agg(requester.display_name order by d.created_at)
  from people p
  join logged l on l.user_id = p.addressee_id
  join claimed k on k.addressee_id = p.addressee_id
  join due d on d.addressee_id = k.addressee_id and d.requester_id = k.requester_id
  join public.profiles requester on requester.id = k.requester_id
  group by l.id, p.address, p.token;
end;
$$;

-- It returns email addresses: only the server (with the secret key) may run it.
revoke execute on function public.claim_friend_reminders(int) from public, anon, authenticated;
grant execute on function public.claim_friend_reminders(int) to service_role;

-- When Resend turns a whole batch away, the server takes the log entries back (and so the claims) to try another day.
grant delete on public.sent_emails to service_role;
