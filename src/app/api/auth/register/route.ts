import type { NextRequest } from "next/server";
import { handleRouteError, jsonOk, parseJsonBody } from "@/lib/api/http";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  toPublicUser,
} from "@/lib/auth/session";
import { registerUser } from "@/lib/reqres/service";
import { registerSchema } from "@/lib/validation/auth";

export async function POST(request: NextRequest) {
  const input = await parseJsonBody(request, registerSchema);
  if (!input.ok) return input.response;

  try {
    const identity = await registerUser(input.value);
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
