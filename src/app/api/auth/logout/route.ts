import type { NextRequest } from "next/server";
import { jsonOk, NO_STORE_HEADERS } from "@/lib/api/http";
import { clearSessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const response = jsonOk({ ok: true }, { headers: NO_STORE_HEADERS });
  response.cookies.set(SESSION_COOKIE_NAME, "", clearSessionCookieOptions(request));
  return response;
}
