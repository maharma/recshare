-- "Event" as a kind of recommendation (concerts, festivals, exhibitions…).
-- Keeps the enum in the same order as CATEGORIES in lib/types.ts.
alter type public.rec_category add value if not exists 'event' before 'other';
