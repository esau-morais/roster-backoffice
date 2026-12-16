import type { NextRequest } from "next/server";
import { jsonOk } from "@/lib/api/http";
import { clearSessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";

/** Clears the session cookie. Safe to call when already signed out. */
export async function POST(request: NextRequest) {
  const response = jsonOk({ ok: true }, { headers: { "cache-control": "no-store" } });
  response.cookies.set(SESSION_COOKIE_NAME, "", clearSessionCookieOptions(request));
  return response;
}
