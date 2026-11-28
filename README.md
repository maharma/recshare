# Tipster

Share movies, shows, books, places, food and music with your friends — and see what they recommend.

- Passwordless sign-in with an email or SMS code (Supabase Auth)
- Add friends by their email or mobile number; requests must be accepted
- Recommendations are visible only to you and your accepted friends (enforced by Postgres RLS)
- Categories, 1–5 star ratings, links, locations and photos
- Book suggestions with covers (Open Library), and optional pinning of places on Google Maps (only the place ID is saved)
- Likes, a friends feed with category filters, and profile pages
- In-app notifications (bell + live toast) for friend requests, accepted requests and recommendations sent to you

Built with Next.js 15 (App Router, server actions), Tailwind CSS v4 and Supabase.

## Setup

1. **Create a Supabase project** (or run one locally with `npx supabase start`, which needs Docker).
2. **Apply the schema** in `supabase/migrations/`:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. **Configure auth** in the Supabase dashboard → Authentication:
   - Enable the Email provider. For 6-digit codes, put `{{ .Token }}` in the Magic Link email template.
   - Optional: enable the Phone provider with an SMS provider (Twilio, MessageBird, …) for mobile sign-in.
   - Under URL Configuration, add `http://localhost:3000/auth/confirm` (and your production URL) to the redirect URLs.
4. **Environment**: copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key.
   For phone push notifications also set `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
   (`npx web-push generate-vapid-keys`) and the project's secret key as `SUPABASE_SECRET_KEY` (server only).
   Without them everything else works; there's just no push. `GOOGLE_PLACES_API_KEY` turns on place pinning.
5. Run it:
   ```bash
   npm install
   npm run dev
   ```

## Layout

| Path | What it is |
| --- | --- |
| `app/login` | Email / SMS one-time-code sign-in |
| `app/welcome` | First-run profile setup (name, photo) |
| `app/(app)/` | Signed-in app: feed `/`, `/new`, `/r/[id]`, `/r/[id]/edit`, `/friends`, `/notifications`, `/me`, `/u/[id]`, `/profile` |
| `lib/actions.ts` | All server actions (profile, recommendations, likes, friends) |
| `app/api/suggest/` | Search-as-you-type for books and places (signed-in users only) |
| `lib/session.ts` | Per-request signed-in user + profile |
| `components/` | UI components |
| `supabase/migrations/` | Tables, RLS policies, storage bucket, `find_user` lookup |
