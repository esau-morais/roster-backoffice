export const DEFAULT_REQRES_BASE_URL = "https://reqres.in/api";
export const DEFAULT_REQRES_TIMEOUT_MS = 10_000;

export interface ReqResConfig {
  baseUrl: string;
  apiKey: string | null;
  /** When true, known ReqRes demo limitations are answered with a simulated success. */
  fallback: boolean;
  timeoutMs: number;
}

const FALSY = new Set(["false", "0", "no", "off"]);

/**
 * Reads ReqRes settings from the environment on every call so tests and
 * deployments can change them without restarting module state.
 */
export function getReqResConfig(
  env: Partial<Record<string, string | undefined>> = process.env,
): ReqResConfig {
  const rawBaseUrl = env.REQRES_API_BASE_URL?.trim() || DEFAULT_REQRES_BASE_URL;
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const apiKey = env.REQRES_API_KEY?.trim() || null;

  const rawFallback = env.REQRES_FALLBACK?.trim().toLowerCase();
  const fallback = rawFallback ? !FALSY.has(rawFallback) : true;

  const parsedTimeout = Number(env.REQRES_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout > 0
      ? parsedTimeout
      : DEFAULT_REQRES_TIMEOUT_MS;

  return { baseUrl, apiKey, fallback, timeoutMs };
}
