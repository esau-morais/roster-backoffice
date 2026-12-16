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
import { registerUser } from "@/lib/reqres/service";
import { registerSchema } from "@/lib/validation/auth";

/**
 * Creates a Roster session. The form validates too, but the password pair is
 * re-checked here so a mismatch never reaches ReqRes /register.
 */
export async function POST(request: NextRequest) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) {
    return jsonError(parsed.status, parsed.code, parsed.message);
  }

  const validation = registerSchema.safeParse(parsed.data);
  if (!validation.success) {
    return jsonError(
      422,
      "validation_error",
      "Please check the highlighted fields.",
      fieldErrorsFromZod(validation.error),
    );
  }

  try {
    const identity = await registerUser(validation.data);
    const token = await createSessionToken(identity);
    const response = jsonOk(
      { user: toPublicUser(identity), redirectTo: "/dashboard" },
      { status: 201 },
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(request));
    return response;
  } catch (error) {
    return handleRouteError(error, "auth/register");
  }
}
