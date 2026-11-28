-- The exact Google Maps place a recommendation is about, when its author pins one.
-- Google's policy allows storing only the place ID long term, not the name or address Google returns, so the
-- title and location stay whatever the author typed and this only makes the Maps link exact.
alter table public.recommendations
  add column place_id text check (place_id ~ '^[A-Za-z0-9_-]{10,255}$');
