import type { NextRequest } from "next/server";
import { handleRouteError, jsonOk } from "@/lib/api/http";
import { NO_STORE_HEADERS, sessionFromRequest } from "@/lib/api/route-session";
import { readUserPayload } from "@/lib/api/user-payload";
import { createUser, listAllUsers } from "@/lib/reqres/service";

export async function GET(request: NextRequest) {
  const auth = await sessionFromRequest(request);
  if (!auth.ok) return auth.response;

  try {
    const users = await listAllUsers(auth.session.reqresToken);
    return jsonOk({ users }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/list");
  }
}

export async function POST(request: NextRequest) {
  const auth = await sessionFromRequest(request);
  if (!auth.ok) return auth.response;

  const payload = await readUserPayload(request);
  if (!payload.ok) return payload.response;

  try {
    const user = await createUser(auth.session.reqresToken, payload.input);
    return jsonOk({ user }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/create");
  }
}
