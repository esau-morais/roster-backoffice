import type { NextRequest } from "next/server";
import {
  handleRouteError,
  jsonOk,
  NO_STORE_HEADERS,
  parseJsonBody,
  sessionFromRequest,
} from "@/lib/api/http";
import { createUser, listAllUsers } from "@/lib/reqres/service";
import { userInputSchema } from "@/lib/validation/user";

export async function GET(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session.ok) return session.response;

  try {
    const users = await listAllUsers(session.value.reqresToken);
    return jsonOk({ users }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/list");
  }
}

export async function POST(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session.ok) return session.response;

  const input = await parseJsonBody(request, userInputSchema);
  if (!input.ok) return input.response;

  try {
    const user = await createUser(session.value.reqresToken, input.value);
    return jsonOk({ user }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/create");
  }
}
