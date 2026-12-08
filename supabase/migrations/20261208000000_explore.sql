-- Explore: a page listing every public recommendation, newest, top rated or most viewed first.

-- How many times a public recommendation has been opened. Counted by record_recommendation_view() below: once per
-- device, never its author's own views, nothing stored about who viewed it.
alter table public.recommendations add column view_count integer not null default 0 check (view_count >= 0);

-- Authors may write everything about their recommendations except the view count. Postgres ignores column grants while
-- a table-wide one exists, so swap the table-wide insert and update for the columns the app writes.
revoke insert, update on public.recommendations from authenticated;
grant insert (user_id, category, title, description, link_url, image_url, location_text, rating, is_public)
  on public.recommendations to authenticated;
grant update (category, title, description, link_url, image_url, location_text, rating, is_public, updated_at)
  on public.recommendations to authenticated;

-- Counts one view of a public recommendation. Anyone may call it, signed in or not; the page calls it from the browser
-- (so link-preview bots don't count) at most once per device. Its author's own views don't count.
create or replace function public.record_recommendation_view(rec_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.recommendations r
  set view_count = r.view_count + 1
  where r.id = rec_id and r.is_public and r.user_id is distinct from auth.uid();
$$;

revoke execute on function public.record_recommendation_view(uuid) from public;
grant execute on function public.record_recommendation_view(uuid) to anon, authenticated;

-- The Explore page's three orders.
create index recommendations_public_created_idx on public.recommendations (created_at desc) where is_public;
create index recommendations_public_rating_idx on public.recommendations (rating desc nulls last, created_at desc)
  where is_public;
create index recommendations_public_views_idx on public.recommendations (view_count desc, created_at desc)
  where is_public;
