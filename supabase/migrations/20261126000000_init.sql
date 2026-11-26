-- RecShare initial schema: profiles, private contacts, friendships, recommendations, likes, storage.

-- ---------------------------------------------------------------------------
-- Profiles (public info, readable by any signed-in user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 60),
  avatar_url text,
  bio text check (char_length(bio) <= 280),
  created_at timestamptz not null default now()
);

-- Private contact details: only the owner can read them. Used for friend lookup via find_user().
create table public.profile_contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text unique check (email = lower(email)),
  phone text unique check (phone ~ '^[0-9]{6,15}$') -- digits only, with country code, no "+"
);

-- Create profile + contacts row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(trim(coalesce(new.email, ''))), '');
  v_phone text := nullif(regexp_replace(coalesce(new.phone, ''), '[^0-9]', '', 'g'), '');
begin
  -- A verified sign-in identity wins over an unverified claim someone typed into their profile.
  if v_email is not null then
    update public.profile_contacts set email = null where email = v_email;
  end if;
  if v_phone is not null then
    update public.profile_contacts set phone = null where phone = v_phone;
  end if;

  insert into public.profiles (id) values (new.id);
  insert into public.profile_contacts (user_id, email, phone) values (new.id, v_email, v_phone);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Friendships (pending -> accepted; declining/cancelling/unfriending deletes the row)
-- ---------------------------------------------------------------------------
create type public.friendship_status as enum ('pending', 'accepted');

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

-- One relationship per pair, regardless of direction.
create unique index friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id);

create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

-- ---------------------------------------------------------------------------
-- Recommendations
-- ---------------------------------------------------------------------------
create type public.rec_category as enum ('movie', 'show', 'book', 'place', 'food', 'music', 'other');

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category public.rec_category not null,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  link_url text check (link_url ~* '^https?://'),
  image_url text,
  location_text text check (char_length(location_text) <= 200),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recommendations_user_created_idx on public.recommendations (user_id, created_at desc);
create index recommendations_created_idx on public.recommendations (created_at desc);

create table public.recommendation_likes (
  recommendation_id uuid not null references public.recommendations (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (recommendation_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Friend lookup by exact email or phone. Returns public info only.
-- ---------------------------------------------------------------------------
create or replace function public.find_user(contact text)
returns table (id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.avatar_url
  from public.profile_contacts c
  join public.profiles p on p.id = c.user_id
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (
      (position('@' in contact) > 0 and c.email = lower(trim(contact)))
      or (position('@' in contact) = 0
          and c.phone = regexp_replace(contact, '[^0-9]', '', 'g')
          and length(regexp_replace(contact, '[^0-9]', '', 'g')) >= 6)
    )
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.friendships enable row level security;
alter table public.recommendations enable row level security;
alter table public.recommendation_likes enable row level security;

-- profiles
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "users update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- profile_contacts
create policy "users read own contacts" on public.profile_contacts
  for select to authenticated using (user_id = auth.uid());
create policy "users update own contacts" on public.profile_contacts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- friendships
create policy "parties see friendship" on public.friendships
  for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy "users send requests" on public.friendships
  for insert to authenticated with check (requester_id = auth.uid() and status = 'pending');
create policy "addressee accepts" on public.friendships
  for update to authenticated using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
create policy "either party removes" on public.friendships
  for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

-- recommendations: owner + accepted friends can read; owner writes
create policy "owner and friends read recommendations" on public.recommendations
  for select to authenticated using (user_id = auth.uid() or public.are_friends(auth.uid(), user_id));
create policy "owner inserts recommendations" on public.recommendations
  for insert to authenticated with check (user_id = auth.uid());
create policy "owner updates recommendations" on public.recommendations
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner deletes recommendations" on public.recommendations
  for delete to authenticated using (user_id = auth.uid());

-- likes: visible when the recommendation is visible
create policy "likes visible with recommendation" on public.recommendation_likes
  for select to authenticated
  using (exists (select 1 from public.recommendations r where r.id = recommendation_id));
create policy "users like visible recommendations" on public.recommendation_likes
  for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.recommendations r where r.id = recommendation_id));
create policy "users unlike" on public.recommendation_likes
  for delete to authenticated using (user_id = auth.uid());

-- Explicit grants (signed-in users only; anon gets nothing)
revoke all on public.profiles, public.profile_contacts, public.friendships,
  public.recommendations, public.recommendation_likes from anon;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, bio) on public.profiles to authenticated;
grant select on public.profile_contacts to authenticated;
grant update (email, phone) on public.profile_contacts to authenticated;
grant select, insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated; -- addressee may only flip status
grant select, insert, update, delete on public.recommendations to authenticated;
grant select, insert, delete on public.recommendation_likes to authenticated;
revoke execute on function public.find_user(text) from public, anon;
grant execute on function public.find_user(text) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: public-read bucket for images; users write only into their own folder
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rec-images', 'rec-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "users upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'rec-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "users update own images" on storage.objects
  for update to authenticated
  using (bucket_id = 'rec-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "users delete own images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'rec-images' and (storage.foldername(name))[1] = auth.uid()::text);
