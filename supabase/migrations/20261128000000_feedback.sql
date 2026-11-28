-- Feedback people send from the app. Write-only for users: there is no select policy, so only the
-- project owner reads it (Supabase dashboard / service role). Each row records who sent it.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index feedback_created_at_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;

create policy "users send feedback" on public.feedback
  for insert to authenticated with check (user_id = auth.uid());

revoke all on public.feedback from anon, authenticated;
-- Only the message is writable; user_id, id and created_at always come from their defaults.
grant insert (message) on public.feedback to authenticated;
