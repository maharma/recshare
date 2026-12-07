-- Public recommendations. A recommendation no longer has to be sent to anyone when it's made: its author can
-- save it, share its link, and send it to friends later. Anyone with the link to a public one can see it, signed
-- in or not; liking, saving, ignoring or sending it on needs an account.

-- New recommendations are public unless their author turns it off. Ones made before this were promised "only the
-- friends you pick will see it", so they stay private until their author makes them public.
alter table public.recommendations add column is_public boolean not null default false;
alter table public.recommendations alter column is_public set default true;

-- Signed-in people can open any public recommendation. The likes and marks policies check that the recommendation is
-- visible to you, so this also lets them like it, add it to their watch list or ignore it, and send it on.
drop policy "owner and recipients read recommendations" on public.recommendations;
create policy "owner, recipients and public read recommendations" on public.recommendations
  for select to authenticated
  using (
    user_id = auth.uid()
    or is_public
    or (public.is_recipient(id, auth.uid()) and public.are_friends(auth.uid(), user_id))
  );

-- Feeds list what was sent to you through recommendation_recipients. Unfriending used to hide those recommendations
-- because they stopped being readable; a public one stays readable, so hide the recipient row itself instead.
create or replace function public.recommendation_author(rec uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.user_id from public.recommendations r where r.id = rec;
$$;

revoke execute on function public.recommendation_author(uuid) from public, anon;
grant execute on function public.recommendation_author(uuid) to authenticated;

drop policy "author and self read recipients" on public.recommendation_recipients;
create policy "author and friend recipients read recipients" on public.recommendation_recipients
  for select to authenticated
  using (
    exists (select 1 from public.recommendations r
            where r.id = recommendation_id and r.user_id = auth.uid())
    or (recipient_id = auth.uid()
        and public.are_friends(auth.uid(), public.recommendation_author(recommendation_id)))
  );

-- One public recommendation by id, for people who aren't signed in (and link previews). Returns nothing for a private
-- one. Signed-out visitors get no table access at all, so they can only open a recommendation whose link they have.
create or replace function public.public_recommendation(rec_id uuid)
returns table (
  id uuid,
  user_id uuid,
  category public.rec_category,
  title text,
  description text,
  link_url text,
  image_url text,
  location_text text,
  rating smallint,
  created_at timestamptz,
  author_name text,
  author_avatar_url text,
  like_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.user_id, r.category, r.title, r.description, r.link_url, r.image_url, r.location_text, r.rating,
         r.created_at, p.display_name, p.avatar_url,
         (select count(*) from public.recommendation_likes l where l.recommendation_id = r.id)
  from public.recommendations r
  join public.profiles p on p.id = r.user_id
  where r.id = rec_id and r.is_public;
$$;

revoke execute on function public.public_recommendation(uuid) from public;
grant execute on function public.public_recommendation(uuid) to anon, authenticated;
