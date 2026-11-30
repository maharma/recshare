import type { NextRequest } from "next/server";
import { sendFriendReminders } from "@/lib/email";

export const maxDuration = 60;

/**
 * Emails people whose friend requests have waited a few days. Vercel calls it once a day (vercel.json) and sends
 * CRON_SECRET along. Without that secret set it refuses everyone, which keeps it off on the dev site.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await sendFriendReminders();
  return Response.json(result, { status: "error" in result ? 500 : 200 });
}
