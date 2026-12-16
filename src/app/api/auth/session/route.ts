import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/http";
import {
  SESSION_COOKIE_NAME,
  toPublicUser,
  verifySessionToken,
} from "@/lib/auth/session";

const NO_STORE = { "cache-control": "no-store" };

/** Returns the signed-in user's public identity; never exposes the ReqRes token. */
export async function GET(request: NextRequest) {
  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );
  if (!session) {
    return jsonError(401, "unauthenticated", "No active session.");
  }
  const response = jsonOk({ authenticated: true, user: toPublicUser(session) });
  response.headers.set("cache-control", NO_STORE["cache-control"]);
  return response;
}
