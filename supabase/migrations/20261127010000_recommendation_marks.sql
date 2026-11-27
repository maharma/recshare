-- Per-user marks on recommendations sent to them: add to watch list, or ignore (hide from the feed).
-- A recommendation has at most one mark per user, so watching and ignoring are mutually exclusive.

create table public.recommendation_marks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recommendation_id uuid not null references public.recommendations (id) on delete cascade,
  kind text not null check (kind in ('watch', 'ignore')),
  created_at timestamptz not null default now(),
  primary key (user_id, recommendation_id)
);

create index recommendation_marks_rec_idx on public.recommendation_marks (recommendation_id);

alter table public.recommendation_marks enable row level security;

-- Marks are private: you only ever see your own.
create policy "users read own marks" on public.recommendation_marks
  for select to authenticated using (user_id = auth.uid());
-- You can only mark recommendations you can see (the subquery runs under your RLS).
create policy "users mark visible recommendations" on public.recommendation_marks
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.recommendations r where r.id = recommendation_id)
  );
create policy "users change own marks" on public.recommendation_marks
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "users remove own marks" on public.recommendation_marks
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.recommendation_marks from anon;
grant select, insert, delete on public.recommendation_marks to authenticated;
grant update (kind, created_at) on public.recommendation_marks to authenticated;
