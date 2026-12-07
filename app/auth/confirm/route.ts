import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { RETURN_COOKIE, returnPathFromCookie } from "@/lib/returnTo";

/** Finishes sign-in: Google OAuth and email magic links (PKCE `code`) or `token_hash` email links. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;

  // Google sends the user back with ?error=... when they cancel or something goes wrong.
  if (searchParams.get("error")) return NextResponse.redirect(`${origin}/login?error=oauth`);

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }
  if (!ok) return NextResponse.redirect(`${origin}/login?error=link`);

  // Back to the page they signed in from (e.g. a shared recommendation), if the login page remembered one.
  const back = returnPathFromCookie(request.cookies.get(RETURN_COOKIE)?.value);
  const response = NextResponse.redirect(`${origin}${back ?? "/"}`);
  if (back) {
    // Someone new still has to pick a name first (the app sends them to /welcome), and onboarding brings them
    // back here afterwards, so keep it for them.
    const { data: auth } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", auth.user?.id ?? "")
      .maybeSingle();
    if (profile?.display_name) response.cookies.delete(RETURN_COOKIE);
  }
  return response;
}
