import type { NextRequest } from "next/server";
import {
  fieldErrorsFromZod,
  handleRouteError,
  jsonError,
  jsonOk,
  readJsonBody,
} from "@/lib/api/http";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  toPublicUser,
} from "@/lib/auth/session";
import { loginUser } from "@/lib/reqres/service";
import { loginSchema } from "@/lib/validation/auth";

/** Verifies credentials with ReqRes and starts an httpOnly cookie session. */
export async function POST(request: NextRequest) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) {
    return jsonError(parsed.status, parsed.code, parsed.message);
  }

  const validation = loginSchema.safeParse(parsed.data);
  if (!validation.success) {
    return jsonError(
      422,
      "validation_error",
      "Please check the highlighted fields.",
      fieldErrorsFromZod(validation.error),
    );
  }

  try {
    const identity = await loginUser(validation.data);
    const token = await createSessionToken(identity);
    const response = jsonOk({
      user: toPublicUser(identity),
      redirectTo: "/dashboard",
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(request));
    return response;
  } catch (error) {
    return handleRouteError(error, "auth/login");
  }
}
