import { getReqResConfig } from "./config";
import { ReqResTransportError } from "./errors";

export interface ReqResRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  timeoutMs?: number;
}

export interface ReqResResult {
  status: number;
  ok: boolean;
  body: unknown;
}

export async function reqResRequest(
  path: string,
  options: ReqResRequestOptions = {},
): Promise<ReqResResult> {
  const config = getReqResConfig();
  const method = options.method ?? "GET";
  const url = `${config.baseUrl}/${path.replace(/^\/+/, "")}`;

  const headers = new Headers({ accept: "application/json" });
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  if (options.token) {
    headers.set("authorization", `Bearer ${options.token}`);
  }
  if (config.apiKey) {
    headers.set("x-api-key", config.apiKey);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? config.timeoutMs),
    });
  } catch (error) {
    const reason =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
        ? "timed out"
        : "network failure";
    throw new ReqResTransportError(`ReqRes request ${method} ${path} ${reason}`, {
      cause: error,
    });
  }

  let body: unknown = null;
  try {
    const raw = await response.text();
    body = raw.length > 0 ? JSON.parse(raw) : null;
  } catch (error) {
    throw new ReqResTransportError(
      `ReqRes request ${method} ${path} returned an unreadable body`,
      { cause: error },
    );
  }

  return { status: response.status, ok: response.ok, body };
}

export function upstreamErrorMessage(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const record = body as Record<string, unknown>;
  for (const key of ["error", "message"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}
