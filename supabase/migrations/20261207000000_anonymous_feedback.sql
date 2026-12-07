-- Feedback from people who aren't signed in (the home page links to it), sent anonymously. Visitors still can't write
-- to the table themselves: the server inserts it with the secret key (as service_role), after screening out bots. The
-- row's user_id comes out null, because there is no signed-in user.
grant insert (message) on public.feedback to service_role;
