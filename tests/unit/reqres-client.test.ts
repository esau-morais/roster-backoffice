// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_REQRES_BASE_URL,
  DEFAULT_REQRES_TIMEOUT_MS,
  getReqResConfig,
} from "@/lib/reqres/config";
import { reqResRequest, upstreamErrorMessage } from "@/lib/reqres/client";
import { ReqResTransportError } from "@/lib/reqres/errors";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("getReqResConfig", () => {
  it("uses sensible defaults when nothing is configured", () => {
    expect(getReqResConfig({})).toEqual({
      baseUrl: DEFAULT_REQRES_BASE_URL,
      apiKey: null,
      simulateFailures: true,
      timeoutMs: DEFAULT_REQRES_TIMEOUT_MS,
    });
  });

  it("trims the base URL, removes trailing slashes and reads the API key", () => {
    const config = getReqResConfig({
      REQRES_API_BASE_URL: "  https://example.test/api/// ",
      REQRES_API_KEY: "  secret-key ",
      REQRES_TIMEOUT_MS: "2500",
    });
    expect(config.baseUrl).toBe("https://example.test/api");
    expect(config.apiKey).toBe("secret-key");
    expect(config.timeoutMs).toBe(2500);
  });

  it("parses fallback flags and ignores invalid timeouts", () => {
    for (const off of ["false", "FALSE", "0", "no", "off"]) {
      expect(getReqResConfig({ REQRES_FALLBACK: off }).simulateFailures).toBe(false);
    }
    for (const on of ["true", "1", "yes", "anything"]) {
      expect(getReqResConfig({ REQRES_FALLBACK: on }).simulateFailures).toBe(true);
    }
    expect(getReqResConfig({ REQRES_TIMEOUT_MS: "-5" }).timeoutMs).toBe(
      DEFAULT_REQRES_TIMEOUT_MS,
    );
    expect(getReqResConfig({ REQRES_TIMEOUT_MS: "abc" }).timeoutMs).toBe(
      DEFAULT_REQRES_TIMEOUT_MS,
    );
    expect(getReqResConfig({ REQRES_API_KEY: "   " }).apiKey).toBeNull();
  });
});

describe("upstreamErrorMessage", () => {
  it("extracts error or message text from ReqRes payloads", () => {
    expect(upstreamErrorMessage({ error: "user not found" })).toBe("user not found");
    expect(upstreamErrorMessage({ message: "Missing fields" })).toBe("Missing fields");
    expect(upstreamErrorMessage({ error: "  " })).toBe("");
    expect(upstreamErrorMessage(null)).toBe("");
    expect(upstreamErrorMessage("plain text")).toBe("");
    expect(upstreamErrorMessage({})).toBe("");
  });
});

describe("reqResRequest", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("REQRES_API_BASE_URL", "https://reqres.test/api/");
    vi.stubEnv("REQRES_API_KEY", "");
    vi.stubEnv("REQRES_TIMEOUT_MS", "");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("joins the base URL and sends only the headers a GET needs", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));
    const result = await reqResRequest("/users?page=1");
    expect(result).toEqual({ status: 200, ok: true, body: { ok: true } });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://reqres.test/api/users?page=1");
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect(init.cache).toBe("no-store");
    const headers = init.headers as Headers;
    expect(headers.get("accept")).toBe("application/json");
    expect(headers.get("content-type")).toBeNull();
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("x-api-key")).toBeNull();
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends JSON bodies, the bearer token and the optional API key", async () => {
    vi.stubEnv("REQRES_API_KEY", "key-abc");
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "t" }));
    await reqResRequest("/login", {
      method: "POST",
      body: { email: "eve.holt@reqres.in", password: "cityslicka" },
      token: "session-token",
      timeoutMs: 1234,
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(init.method).toBe("POST");
    expect(init.body).toBe(
      JSON.stringify({ email: "eve.holt@reqres.in", password: "cityslicka" }),
    );
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("authorization")).toBe("Bearer session-token");
    expect(headers.get("x-api-key")).toBe("key-abc");
  });

  it("returns non-2xx responses and empty 204 bodies to the caller", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expect(reqResRequest("/users/1", { method: "DELETE" })).resolves.toEqual({
      status: 401,
      ok: false,
      body: { error: "missing_api_key" },
    });

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(reqResRequest("/users/1", { method: "DELETE" })).resolves.toEqual({
      status: 204,
      ok: true,
      body: null,
    });
  });

  it("wraps network and timeout failures in ReqResTransportError", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    const network = reqResRequest("/users?page=1");
    await expect(network).rejects.toBeInstanceOf(ReqResTransportError);
    await expect(network).rejects.toThrow("network failure");

    const timeout = new Error("The operation timed out");
    timeout.name = "TimeoutError";
    fetchMock.mockRejectedValueOnce(timeout);
    await expect(reqResRequest("/users?page=1")).rejects.toThrow("timed out");
  });

  it("treats unreadable response bodies as transport failures", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>gateway error</html>", { status: 200 }),
    );
    await expect(reqResRequest("/users?page=1")).rejects.toThrow("unreadable body");
  });
});
