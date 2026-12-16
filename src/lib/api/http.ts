import { NextResponse } from "next/server";
import { z } from "zod";
import { ReqResError } from "@/lib/reqres/errors";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}

export const MAX_JSON_BODY_CHARS = 16 * 1024;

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

/** Flattens Zod issues into `{ field: [messages] }` for the client forms. */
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

/** Reads a JSON body with a small size cap (auth payloads are tiny). */
export async function readJsonBody(request: Request): Promise<BodyReadResult> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_CHARS) {
    return {
      ok: false,
      status: 413,
      code: "payload_too_large",
      message: "Request body is too large.",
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
      message: "Request body could not be read as JSON.",
    };
  }

  if (raw.length > MAX_JSON_BODY_CHARS) {
    return {
      ok: false,
      status: 413,
      code: "payload_too_large",
      message: "Request body is too large.",
    };
  }
  if (!raw.trim()) {
    return {
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "Request body must be valid JSON.",
    };
  }
  try {
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "Request body must be valid JSON.",
    };
  }
}

/** Maps thrown service errors to API responses without leaking internals. */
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
