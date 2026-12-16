import type { NextRequest } from "next/server";
import { handleRouteError, jsonError, jsonOk } from "@/lib/api/http";
import { NO_STORE_HEADERS, sessionFromRequest } from "@/lib/api/route-session";
import { readUserPayload } from "@/lib/api/user-payload";
import { deleteUser, updateUser } from "@/lib/reqres/service";
import { userIdSchema } from "@/lib/validation/user";

async function readUserId(context: RouteContext<"/api/users/[id]">) {
  const { id } = await context.params;
  return userIdSchema.safeParse(id);
}

const invalidId = () => jsonError(400, "invalid_id", "User id is not valid.");

export async function PUT(
  request: NextRequest,
  context: RouteContext<"/api/users/[id]">,
) {
  const auth = await sessionFromRequest(request);
  if (!auth.ok) return auth.response;

  const id = await readUserId(context);
  if (!id.success) return invalidId();

  const payload = await readUserPayload(request);
  if (!payload.ok) return payload.response;

  try {
    const user = await updateUser(auth.session.reqresToken, id.data, payload.input);
    return jsonOk({ user }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/update");
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/users/[id]">,
) {
  const auth = await sessionFromRequest(request);
  if (!auth.ok) return auth.response;

  const id = await readUserId(context);
  if (!id.success) return invalidId();

  try {
    await deleteUser(auth.session.reqresToken, id.data);
    return jsonOk({ id: id.data }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/delete");
  }
}
