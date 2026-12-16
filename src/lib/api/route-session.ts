import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import type { SessionIdentity } from "@/lib/reqres/types";
import { jsonError } from "./http";

export const NO_STORE_HEADERS = { "cache-control": "no-store" } as const;

type SessionResult =
  | { ok: true; session: SessionIdentity }
  | { ok: false; response: ReturnType<typeof jsonError> };

export async function sessionFromRequest(request: NextRequest): Promise<SessionResult> {
  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );
  if (session) return { ok: true, session };
  return {
    ok: false,
    response: jsonError(
      401,
      "unauthenticated",
      "Your session has ended. Sign in again.",
    ),
  };
}
