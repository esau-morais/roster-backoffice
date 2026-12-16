import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { ReqResError } from "@/lib/reqres/errors";
import type { SessionIdentity } from "@/lib/reqres/types";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}

export const MAX_JSON_BODY_CHARS = 16 * 1024;

export const NO_STORE_HEADERS = { "cache-control": "no-store" } as const;

type Guarded<T> =
  { ok: true; value: T } | { ok: false; response: NextResponse<ApiErrorPayload> };

export function jsonOk<T>(
  data: T,
  init: { status?: number; headers?: HeadersInit } = {},
): NextResponse<T> {
  return NextResponse.json(data, { status: init.status ?? 200, headers: init.headers });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
): NextResponse<ApiErrorPayload> {
  const error: ApiErrorPayload["error"] = { code, message };
  if (fieldErrors && Object.keys(fieldErrors).length > 0) {
    error.fieldErrors = fieldErrors;
  }
  return NextResponse.json({ error }, { status });
}

export function fieldErrorsFromZod(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    (result[key] ??= []).push(issue.message);
  }
  return result;
}

export type BodyReadResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      status: 400 | 413;
      code: "invalid_json" | "payload_too_large";
      message: string;
    };

export async function readJsonBody(request: Request): Promise<BodyReadResult> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_CHARS) {
    return {
      ok: false,
      status: 413,
      code: "payload_too_large",
      message: "That request was too large. Try again with less text.",
    };
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "We couldn't read that request. Reload the page and try again.",
    };
  }

  if (raw.length > MAX_JSON_BODY_CHARS) {
    return {
      ok: false,
      status: 413,
      code: "payload_too_large",
      message: "That request was too large. Try again with less text.",
    };
  }
  if (!raw.trim()) {
    return {
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "We couldn't read that request. Reload the page and try again.",
    };
  }
  try {
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "We couldn't read that request. Reload the page and try again.",
    };
  }
}

export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<Guarded<z.output<Schema>>> {
  const body = await readJsonBody(request);
  if (!body.ok) {
    return { ok: false, response: jsonError(body.status, body.code, body.message) };
  }
  const validation = schema.safeParse(body.data);
  if (!validation.success) {
    return {
      ok: false,
      response: jsonError(
        422,
        "validation_error",
        "Please check the highlighted fields.",
        fieldErrorsFromZod(validation.error),
      ),
    };
  }
  return { ok: true, value: validation.data };
}

export async function sessionFromRequest(
  request: NextRequest,
): Promise<Guarded<SessionIdentity>> {
  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );
  if (session) return { ok: true, value: session };
  return {
    ok: false,
    response: jsonError(
      401,
      "unauthenticated",
      "You've been signed out. Sign in again.",
    ),
  };
}

export function handleRouteError(
  error: unknown,
  scope = "api",
): NextResponse<ApiErrorPayload> {
  if (error instanceof ReqResError) {
    if (error.upstreamStatus) {
      console.warn(
        `[${scope}] ReqRes returned ${error.upstreamStatus} (${error.upstreamError || error.code})`,
      );
    }
    return jsonError(error.status, error.code, error.message);
  }
  console.error(`[${scope}] unexpected error`, error);
  return jsonError(
    500,
    "internal_error",
    "Something went wrong on our side. Please try again.",
  );
}
