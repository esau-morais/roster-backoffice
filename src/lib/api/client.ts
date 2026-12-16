export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    options: { status: number; code: string; fieldErrors?: Record<string, string[]> },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

export function apiErrorMessage(error: unknown): string {
  return error instanceof ApiClientError ? error.message : FALLBACK_MESSAGE;
}

export function serverFieldErrors<Field extends string>(
  error: unknown,
  fields: readonly Field[],
): Array<[Field, string]> {
  if (!(error instanceof ApiClientError)) return [];
  return fields.flatMap((field): Array<[Field, string]> => {
    const message = error.fieldErrors?.[field]?.[0];
    return message ? [[field, message]] : [];
  });
}

function asFieldErrors(value: unknown): Record<string, string[]> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(value)) {
    if (
      Array.isArray(messages) &&
      messages.every((item): item is string => typeof item === "string")
    ) {
      result[key] = messages;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = options.method ?? "GET";
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        accept: "application/json",
        ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiClientError(
      "We couldn't reach the server. Check your connection and try again.",
      { status: 0, code: "network_error" },
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === "object"
        ? (
            payload as {
              error?: { message?: unknown; code?: unknown; fieldErrors?: unknown };
            }
          ).error
        : undefined;
    const message =
      typeof errorPayload?.message === "string"
        ? errorPayload.message
        : FALLBACK_MESSAGE;
    const code =
      typeof errorPayload?.code === "string" ? errorPayload.code : "unknown_error";
    throw new ApiClientError(message, {
      status: response.status,
      code,
      fieldErrors: asFieldErrors(errorPayload?.fieldErrors),
    });
  }

  return payload as T;
}

export function postJson<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, { method: "POST", body });
}
