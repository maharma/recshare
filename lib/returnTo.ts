/**
 * Where to go back to after signing in, e.g. the public recommendation someone wanted to like. The login page keeps it
 * in this cookie, so it survives the trip to Google or the email inbox; /auth/confirm and onboarding read it.
 */
export const RETURN_COOKIE = "tipster_return_to";

/** `path` if it is a page on this site to go back to after signing in, else null (so it can't redirect elsewhere). */
export function safeReturnPath(path: string | null | undefined) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
  // Backslashes and control characters can turn "/…" into another site once a browser parses it.
  if (/[\\\u0000-\u001f\u007f]/.test(path)) return null;
  if (/^\/(login|auth)(?=[/?#]|$)/.test(path)) return null;
  return path;
}

/** The return path stored in the cookie, if it is a safe one. */
export function returnPathFromCookie(raw: string | undefined) {
  if (!raw) return null;
  try {
    return safeReturnPath(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

/** The login page, coming back to `path` afterwards. */
export function loginHref(path: string) {
  return `/login?next=${encodeURIComponent(path)}`;
}
