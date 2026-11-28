-- The push sender (lib/push.ts) runs on the server with the Supabase secret key, as service_role.
-- On this project new tables give service_role no read/write by default, so grant exactly what it uses.

-- Manage device subscriptions (save / upsert, read for sending, delete when gone or turned off).
grant select, insert, update, delete on public.push_subscriptions to service_role;

-- Claim notifications to push (update pushed_at ... returning) and count unread for the app-icon badge.
grant select on public.notifications to service_role;
grant update (pushed_at) on public.notifications to service_role;

-- Embedded in the claimed notifications: who did it, and the friendship / recommendation it's about.
grant select on public.profiles, public.friendships, public.recommendations to service_role;
