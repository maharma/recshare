-- In-app notifications: a friend request was sent to you, a request you sent was accepted, or a
-- friend sent you a recommendation. Rows are written only by the triggers below (users can't insert),
-- and each user can read and mark read only their own.

create type public.notification_kind as enum ('friend_request', 'friend_accepted', 'recommendation');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,  -- who is notified
  actor_id uuid not null references public.profiles (id) on delete cascade, -- who caused it
  kind public.notification_kind not null,
  -- Deleting the friendship (declined, cancelled, unfriended) or the recommendation removes the notification.
  friendship_id uuid references public.friendships (id) on delete cascade,
  recommendation_id uuid references public.recommendations (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'recommendation') = (recommendation_id is not null)),
  check ((kind <> 'recommendation') = (friendship_id is not null))
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;
create index notifications_friendship_idx on public.notifications (friendship_id);
create index notifications_recommendation_idx on public.notifications (recommendation_id);
-- One "sent you a recommendation" per person per recommendation, even if the author re-saves it.
create unique index notifications_rec_once_idx
  on public.notifications (user_id, recommendation_id) where kind = 'recommendation';

-- ---------------------------------------------------------------------------
-- Triggers that create (and tidy up) notifications
-- ---------------------------------------------------------------------------
create or replace function public.notify_friendship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    insert into public.notifications (user_id, actor_id, kind, friendship_id)
    values (new.addressee_id, new.requester_id, 'friend_request', new.id);
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' then
    insert into public.notifications (user_id, actor_id, kind, friendship_id)
    values (new.requester_id, new.addressee_id, 'friend_accepted', new.id);
    -- The request has been answered, so it no longer needs attention.
    update public.notifications set read_at = now()
    where friendship_id = new.id and kind = 'friend_request' and read_at is null;
  elsif tg_op = 'DELETE' and old.status = 'accepted' then
    -- Unfriended: recommendations between the two are no longer visible, so drop those notifications.
    delete from public.notifications
    where kind = 'recommendation'
      and ((user_id = old.requester_id and actor_id = old.addressee_id)
           or (user_id = old.addressee_id and actor_id = old.requester_id));
  end if;
  return null;
end;
$$;

create trigger friendships_notify
  after insert or update of status or delete on public.friendships
  for each row execute function public.notify_friendship();

create or replace function public.notify_recommendation_recipient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, actor_id, kind, recommendation_id)
    select new.recipient_id, r.user_id, 'recommendation', r.id
    from public.recommendations r
    where r.id = new.recommendation_id
    on conflict (user_id, recommendation_id) where kind = 'recommendation' do nothing;
  else
    -- Removed from the recipients: they can't open it any more.
    delete from public.notifications
    where kind = 'recommendation' and user_id = old.recipient_id and recommendation_id = old.recommendation_id;
  end if;
  return null;
end;
$$;

create trigger recommendation_recipients_notify
  after insert or delete on public.recommendation_recipients
  for each row execute function public.notify_recommendation_recipient();

-- Trigger functions run only from their triggers.
revoke execute on function public.notify_friendship() from public, anon, authenticated;
revoke execute on function public.notify_recommendation_recipient() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security: your own notifications only; the only change you can make is marking read
-- ---------------------------------------------------------------------------
alter table public.notifications enable row level security;

create policy "users read own notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "users mark own notifications read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Live delivery to the open app (Supabase Realtime applies the select policy above per subscriber).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

-- Requests already waiting for an answer show up as unread notifications.
insert into public.notifications (user_id, actor_id, kind, friendship_id, created_at)
select f.addressee_id, f.requester_id, 'friend_request', f.id, f.created_at
from public.friendships f
where f.status = 'pending';
