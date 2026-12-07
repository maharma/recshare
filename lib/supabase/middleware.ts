import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeReturnPath } from "@/lib/returnTo";

// /email: unsubscribe links work without signing in. /api/cron: scheduled jobs, which check a secret instead.
const PUBLIC_PATHS = ["/login", "/auth", "/email", "/api/cron"];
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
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
