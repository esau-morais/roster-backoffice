import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError, apiRequest, postJson } from "@/lib/api/client";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiRequest", () => {
  it("sends a credentialed GET without a content type or body", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ authenticated: true }));
    await expect(apiRequest("/api/auth/session")).resolves.toEqual({
      authenticated: true,
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/session");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("same-origin");
    expect(init.cache).toBe("no-store");
    expect(init.body).toBeUndefined();
    const headers = init.headers as Record<string, string>;
    expect(headers.accept).toBe("application/json");
    expect(headers["content-type"]).toBeUndefined();
  });

  it("serialises JSON bodies with postJson", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));
    await expect(postJson("/api/users", { firstName: "Ada" })).resolves.toEqual({
      ok: true,
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ firstName: "Ada" }));
    expect((init.headers as Record<string, string>)["content-type"]).toBe(
      "application/json",
    );
  });

  it("returns null when a successful response has no JSON body", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(apiRequest("/api/users/1", { method: "DELETE" })).resolves.toBeNull();
  });

  it("throws ApiClientError with the server message, code and field errors", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "validation_error",
            message: "Please check the highlighted fields.",
            fieldErrors: { email: ["Email is already registered."], bad: "nope" },
          },
        },
        422,
      ),
    );

    const failure = apiRequest("/api/auth/register", { method: "POST", body: {} });
    await expect(failure).rejects.toBeInstanceOf(ApiClientError);
    const error = (await failure.catch((caught: unknown) => caught)) as ApiClientError;
    expect(error.message).toBe("Please check the highlighted fields.");
    expect(error.status).toBe(422);
    expect(error.code).toBe("validation_error");
    expect(error.fieldErrors).toEqual({ email: ["Email is already registered."] });
  });

  it("falls back to a generic message for non-JSON or unknown error payloads", async () => {
    fetchMock.mockResolvedValueOnce(new Response("Bad gateway", { status: 502 }));
    await expect(apiRequest("/api/users")).rejects.toMatchObject({
      message: "Something went wrong. Please try again.",
      status: 502,
      code: "unknown_error",
      fieldErrors: undefined,
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { fieldErrors: ["oops"] } }, 400),
    );
    await expect(apiRequest("/api/users")).rejects.toMatchObject({
      message: "Something went wrong. Please try again.",
      code: "unknown_error",
      fieldErrors: undefined,
    });
  });

  it("wraps network failures in a connection error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(apiRequest("/api/auth/login")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 0,
      code: "network_error",
      message: "We couldn't reach the server. Check your connection and try again.",
    });
  });

  it("rethrows aborted requests so callers can ignore cancellations", async () => {
    const controller = new AbortController();
    controller.abort();
    const abortError = new DOMException("Aborted", "AbortError");
    fetchMock.mockRejectedValueOnce(abortError);

    const failure = apiRequest("/api/users", { signal: controller.signal });
    await expect(failure).rejects.toBe(abortError);
  });
});
