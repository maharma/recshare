# Tipster

Share movies, shows, books, places, food, music and events with your friends — and see what they recommend.

- Passwordless sign-in with an email link or SMS code (Supabase Auth)
- Add friends by their email or mobile number; requests must be accepted
- Send a recommendation to chosen friends now or later; friends see only what was sent to them (enforced by Postgres RLS)
- Public recommendations (the default) can be shared by link and viewed without an account; liking, saving,
  ignoring or sending one on asks the visitor to sign in, then brings them back to it
- Categories, 1–5 star ratings, links, locations and photos
- Likes, a friends feed with category filters, and profile pages
- In-app notifications (bell + live toast) for friend requests, accepted requests and recommendations sent to you
- Emails for the same things, with an opt-out
- A reminder email, once, when a friend request has waited 3 days for an answer

Built with Next.js 15 (App Router, server actions), Tailwind CSS v4 and Supabase.

## Setup

1. **Create a Supabase project** (or run one locally with `npx supabase start`, which needs Docker).
2. **Apply the schema** in `supabase/migrations/`:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. **Configure auth** in the Supabase dashboard → Authentication:
   - Enable the Email provider. The Confirm signup (new people) and Magic Link (returning people) templates must both
     contain the `{{ .ConfirmationURL }}` link; the sign-in page has no box for an email code.
   - Optional: enable the Phone provider with an SMS provider (Twilio, MessageBird, …) for mobile sign-in.
   - Under URL Configuration, add `http://localhost:3000/auth/confirm` (and your production URL) to the redirect URLs.
4. **Environment**: copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key.
   For phone push notifications also set `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
   (`npx web-push generate-vapid-keys`) and the project's secret key as `SUPABASE_SECRET_KEY` (server only).
   Without them everything else works; there's just no push.
   For notification emails set `RESEND_API_KEY` and `SITE_URL` (plus `SUPABASE_SECRET_KEY`); see `.env.example`.
   For friend request reminders also set `CRON_SECRET` on Vercel, which runs them daily (`vercel.json`).
5. Run it:
   ```bash
   npm install
   npm run dev
   ```

## Layout

| Path | What it is |
| --- | --- |
| `app/login` | Email link / SMS code sign-in |
| `app/welcome` | First-run profile setup (name, photo) |
| `app/(app)/` | Signed-in app: feed `/`, `/new`, `/r/[id]`, `/r/[id]/edit`, `/friends`, `/notifications`, `/me`, `/u/[id]`, `/profile` |
| `lib/actions.ts` | All server actions (profile, recommendations, likes, friends) |
| `app/api/cron/` | Scheduled jobs, called by Vercel Cron |
| `lib/session.ts` | Per-request signed-in user + profile |
| `components/` | UI components |
| `supabase/migrations/` | Tables, RLS policies, storage bucket, `find_user` lookup |
