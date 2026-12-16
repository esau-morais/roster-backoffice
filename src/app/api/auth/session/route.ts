import type { NextRequest } from "next/server";
import { jsonError, jsonOk, NO_STORE_HEADERS } from "@/lib/api/http";
import {
  SESSION_COOKIE_NAME,
  toPublicUser,
  verifySessionToken,
} from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );
  if (!session) {
    return jsonError(401, "unauthenticated", "You're not signed in.");
  }
  return jsonOk(
    { authenticated: true, user: toPublicUser(session) },
    { headers: NO_STORE_HEADERS },
  );
}
