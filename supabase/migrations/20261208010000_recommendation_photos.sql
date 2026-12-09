-- Up to 5 photos per recommendation, in order: the first is the cover shown on cards.

alter table public.recommendations
  add column image_urls text[] not null default '{}'
    check (cardinality(image_urls) <= 5 and array_position(image_urls, null) is null);

update public.recommendations set image_urls = array[image_url] where image_url is not null;

-- image_url is no longer read or written by the app. It stays only so the version deployed before this one keeps
-- working until the new one is live; drop it in a later migration.
comment on column public.recommendations.image_url is 'Deprecated: replaced by image_urls. Drop once no deployment reads it.';

grant insert (image_urls), update (image_urls) on public.recommendations to authenticated;

-- The signed-out view of a public recommendation returns its photos instead of the single photo. A function's result
-- columns can't change in place, so it's recreated.
drop function public.public_recommendation(uuid);
create function public.public_recommendation(rec_id uuid)
returns table (
  id uuid,
  user_id uuid,
  category public.rec_category,
  title text,
  description text,
  link_url text,
  image_urls text[],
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
  select r.id, r.user_id, r.category, r.title, r.description, r.link_url, r.image_urls, r.location_text, r.rating,
         r.created_at, p.display_name, p.avatar_url,
         (select count(*) from public.recommendation_likes l where l.recommendation_id = r.id)
  from public.recommendations r
  join public.profiles p on p.id = r.user_id
  where r.id = rec_id and r.is_public;
$$;

revoke execute on function public.public_recommendation(uuid) from public;
grant execute on function public.public_recommendation(uuid) to anon, authenticated;
