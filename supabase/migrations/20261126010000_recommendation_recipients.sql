-- Recommendations are sent to specific friends instead of being visible to every friend.
-- A recommendation is visible to its author, and to each chosen recipient while they remain friends.

create table public.recommendation_recipients (
  recommendation_id uuid not null references public.recommendations (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (recommendation_id, recipient_id)
);

create index recommendation_recipients_recipient_idx on public.recommendation_recipients (recipient_id);

-- Security definer so the recommendations policy can check recipients without RLS recursion.
create or replace function public.is_recipient(rec uuid, u uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recommendation_recipients rr
    where rr.recommendation_id = rec and rr.recipient_id = u
  );
$$;

revoke execute on function public.is_recipient(uuid, uuid) from public, anon;
grant execute on function public.is_recipient(uuid, uuid) to authenticated;

-- Replace "all friends can read" with "author, or a recipient who is still a friend".
drop policy "owner and friends read recommendations" on public.recommendations;
create policy "owner and recipients read recommendations" on public.recommendations
  for select to authenticated
  using (
    user_id = auth.uid()
    or (public.is_recipient(id, auth.uid()) and public.are_friends(auth.uid(), user_id))
  );

alter table public.recommendation_recipients enable row level security;

-- The author sees the full recipient list; a recipient sees only their own row.
create policy "author and self read recipients" on public.recommendation_recipients
  for select to authenticated
  using (
    recipient_id = auth.uid()
    or exists (select 1 from public.recommendations r
               where r.id = recommendation_id and r.user_id = auth.uid())
  );
-- Only the author can add recipients, and only people who are currently their friends.
create policy "author adds friend recipients" on public.recommendation_recipients
  for insert to authenticated
  with check (
    public.are_friends(auth.uid(), recipient_id)
    and exists (select 1 from public.recommendations r
                where r.id = recommendation_id and r.user_id = auth.uid())
  );
create policy "author removes recipients" on public.recommendation_recipients
  for delete to authenticated
  using (exists (select 1 from public.recommendations r
                 where r.id = recommendation_id and r.user_id = auth.uid()));

revoke all on public.recommendation_recipients from anon;
grant select, insert, delete on public.recommendation_recipients to authenticated;

-- Existing recommendations get no recipients, so they become private to their author
-- until the author edits them and picks who to send them to.
