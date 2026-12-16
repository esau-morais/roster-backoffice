import type { NextRequest } from "next/server";
import {
  handleRouteError,
  jsonError,
  jsonOk,
  NO_STORE_HEADERS,
  parseJsonBody,
  sessionFromRequest,
} from "@/lib/api/http";
import { deleteUser, updateUser } from "@/lib/reqres/service";
import { userIdSchema, userInputSchema } from "@/lib/validation/user";

export async function PUT(
  request: NextRequest,
  context: RouteContext<"/api/users/[id]">,
) {
  const session = await sessionFromRequest(request);
  if (!session.ok) return session.response;

  const id = userIdSchema.safeParse((await context.params).id);
  if (!id.success) return jsonError(400, "invalid_id", "We couldn't find that user.");

  const input = await parseJsonBody(request, userInputSchema);
  if (!input.ok) return input.response;

  try {
    const user = await updateUser(session.value.reqresToken, id.data, input.value);
    return jsonOk({ user }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/update");
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/users/[id]">,
) {
  const session = await sessionFromRequest(request);
  if (!session.ok) return session.response;

  const id = userIdSchema.safeParse((await context.params).id);
  if (!id.success) return jsonError(400, "invalid_id", "We couldn't find that user.");

  try {
    await deleteUser(session.value.reqresToken, id.data);
    return jsonOk({ id: id.data }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError(error, "users/delete");
  }
}
