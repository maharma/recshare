-- People search for adding friends: partial match on display name, or exact match on a full email
-- (or phone number). Partial emails never match, so contact details can't be probed.
-- Returns public profile info plus the caller's friendship status with each person.
create or replace function public.search_users(q text)
returns table (id uuid, display_name text, avatar_url text, relation text)
language sql
stable
security definer
set search_path = ''
as $$
  with term as (
    select
      trim(q) as raw,
      lower(trim(q)) as lowered,
      regexp_replace(trim(q), '[^0-9]', '', 'g') as digits,
      -- escape LIKE wildcards so "%" or "_" in the query are literal
      replace(replace(replace(trim(q), '\', '\\'), '%', '\%'), '_', '\_') as pattern
  ),
  matches as (
    select p.id, p.display_name, p.avatar_url,
           (c.email = t.lowered or c.phone = t.digits) as exact
    from public.profiles p
    join public.profile_contacts c on c.user_id = p.id
    cross join term t
    where auth.uid() is not null
      and p.id <> auth.uid()
      and char_length(t.raw) >= 2
      and (
        (position('@' in t.raw) > 0 and c.email = t.lowered)
        or (position('@' in t.raw) = 0 and t.raw ~ '^[+0-9 ()-]+$'
            and length(t.digits) >= 6 and c.phone = t.digits)
        or (position('@' in t.raw) = 0 and p.display_name ilike '%' || t.pattern || '%')
      )
  )
  select m.id, m.display_name, m.avatar_url,
         case
           when f.status = 'accepted' then 'friends'
           when f.status = 'pending' and f.requester_id = auth.uid() then 'outgoing'
           when f.status = 'pending' then 'incoming'
         end as relation
  from matches m
  left join public.friendships f
    on least(f.requester_id, f.addressee_id) = least(m.id, auth.uid())
   and greatest(f.requester_id, f.addressee_id) = greatest(m.id, auth.uid())
  order by m.exact desc, m.display_name nulls last
  limit 10;
$$;

revoke execute on function public.search_users(text) from public, anon;
grant execute on function public.search_users(text) to authenticated;
