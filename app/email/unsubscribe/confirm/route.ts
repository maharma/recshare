import { NextResponse, type NextRequest } from "next/server";
import { unsubscribeByToken } from "@/lib/email";

/** Turns these emails off: from the unsubscribe page's button, or a mail app's one-click unsubscribe. */
export async function POST(request: NextRequest) {
  const ok = await unsubscribeByToken(request.nextUrl.searchParams.get("token"));
  const form = await request.formData().catch(() => null);
  if (form?.get("List-Unsubscribe") === "One-Click") {
    return new NextResponse(ok ? "Unsubscribed" : "Invalid link", { status: ok ? 200 : 400 });
  }
  return NextResponse.redirect(new URL(`/email/unsubscribe?done=${ok ? 1 : 0}`, request.url), 303);
}

/** Opened rather than posted to: show the page with the button. */
export function GET(request: NextRequest) {
  const url = new URL("/email/unsubscribe", request.url);
  url.search = request.nextUrl.search;
  return NextResponse.redirect(url);
}
