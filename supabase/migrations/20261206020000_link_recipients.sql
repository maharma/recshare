-- Opening a shared link counts as being sent the recommendation. When someone signed in opens a public
-- recommendation's link (from WhatsApp, Messages, …), they're added to its recipients, so it shows up in their feed
-- like one a friend sent them, and its author can see who opened it. They needn't be friends with the author.

alter table public.recommendation_recipients add column via_link boolean not null default false;

-- Records that the signed-in user opened a public recommendation's link. Nothing for their own, private ones, or ones
-- they already have.
create or replace function public.open_shared_recommendation(rec_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.recommendation_recipients (recommendation_id, recipient_id, via_link)
  select r.id, auth.uid(), true
  from public.recommendations r
  where r.id = rec_id and r.is_public and auth.uid() is not null and r.user_id <> auth.uid()
  on conflict (recommendation_id, recipient_id) do nothing;
$$;

revoke execute on function public.open_shared_recommendation(uuid) from public, anon;
grant execute on function public.open_shared_recommendation(uuid) to authenticated;

-- Authors still add only friends, and only as sent by them; link rows come from the function above.
drop policy "author adds friend recipients" on public.recommendation_recipients;
create policy "author adds friend recipients" on public.recommendation_recipients
  for insert to authenticated
  with check (
    not via_link
    and public.are_friends(auth.uid(), recipient_id)
    and exists (select 1 from public.recommendations r
                where r.id = recommendation_id and r.user_id = auth.uid())
  );

-- You keep what you opened from a link whether or not you're friends with its author (it stays only while it's
-- public: the recommendations policy decides that). What a friend sent you still goes away if you unfriend.
drop policy "author and friend recipients read recipients" on public.recommendation_recipients;
create policy "author and recipients read recipients" on public.recommendation_recipients
  for select to authenticated
  using (
    exists (select 1 from public.recommendations r
            where r.id = recommendation_id and r.user_id = auth.uid())
    or (recipient_id = auth.uid()
        and (via_link or public.are_friends(auth.uid(), public.recommendation_author(recommendation_id))))
  );

-- No "sent you a recommendation" notification for a link you opened yourself.
create or replace function public.notify_recommendation_recipient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.via_link then
      return null;
    end if;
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
