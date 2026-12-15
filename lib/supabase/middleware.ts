import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeReturnPath } from "@/lib/returnTo";

// /email: unsubscribe links work without signing in. /feedback: anyone can send it, anonymously if signed out.
// /privacy, /terms: the privacy policy and terms of service. /api/cron: scheduled jobs, which check a secret instead.
const PUBLIC_PATHS = ["/login", "/auth", "/email", "/feedback", "/privacy", "/terms", "/api/cron"];
// A recommendation's page and link-preview image: the page shows public ones to anyone and asks to sign in otherwise.
const PUBLIC_REC = /^\/r\/[0-9a-f-]{36}(\/opengraph-image[^/]*)?\/?$/i;

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims checks the sign-in token locally (refreshing it when it has expired) instead of asking the auth server
  // on every request, which held up the first byte of every page. Pages still call getUser() for the full user.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  const path = request.nextUrl.pathname;
  // The home page lives at "/" only (it's for people who aren't signed in; signed-in people get their feed there).
  if (path === "/landing") return NextResponse.redirect(new URL("/", request.url));
  if (!user && path === "/") {
    const home = NextResponse.rewrite(new URL("/landing", request.url));
    response.cookies.getAll().forEach((cookie) => home.cookies.set(cookie));
    return home;
  }

  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/")) || PUBLIC_REC.test(path);

  if (!user && !isPublic) {
    // Come back to this page after signing in.
    const back = safeReturnPath(path + request.nextUrl.search);
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = back && back !== "/" ? `?next=${encodeURIComponent(back)}` : "";
    return NextResponse.redirect(url);
  }
  if (user && path === "/login") {
    const back = safeReturnPath(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(back ?? "/", request.url));
  }
  return response;
}
