// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as sessionRoute } from "@/app/api/auth/session/route";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/auth/session";

const SECRET = "route-test-session-secret-0123456789-abcdefghijklmnop";
const fetchMock = vi.fn();

const validRegistration = {
  firstName: "Eve",
  lastName: "Holt",
  email: "eve.holt@reqres.in",
  password: "cityslicka",
  confirmPassword: "cityslicka",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function postJsonRequest(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
  });
}

function getRequest(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

async function readError(response: Response) {
  const payload = (await response.json()) as {
    error: { code: string; message: string; fieldErrors?: Record<string, string[]> };
  };
  return payload.error;
}

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  vi.stubEnv("REQRES_API_BASE_URL", "https://reqres.test/api");
  vi.stubEnv("REQRES_API_KEY", "");
  vi.stubEnv("REQRES_FALLBACK", "true");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/auth/register", () => {
  it("creates a session cookie after ReqRes accepts the registration", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 4, token: "reqres-token-4" }));

    const response = await registerRoute(
      postJsonRequest("/api/auth/register", validRegistration),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
      redirectTo: "/dashboard",
    });

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);
    expect(setCookie).not.toMatch(/;\s*Secure/i);

    const cookieValue = response.cookies.get(SESSION_COOKIE_NAME)?.value;
    await expect(verifySessionToken(cookieValue)).resolves.toEqual({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
      reqresToken: "reqres-token-4",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://reqres.test/api/register");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "eve.holt@reqres.in",
      password: "cityslicka",
    });
  });

  it("blocks mismatched passwords before calling ReqRes", async () => {
    const response = await registerRoute(
      postJsonRequest("/api/auth/register", {
        ...validRegistration,
        confirmPassword: "something-else",
      }),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("set-cookie")).toBeNull();
    const error = await readError(response);
    expect(error.code).toBe("validation_error");
    expect(error.fieldErrors?.confirmPassword).toEqual(["Passwords do not match."]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid payloads", async () => {
    const response = await registerRoute(
      postJsonRequest("/api/auth/register", {
        ...validRegistration,
        email: "not-an-email",
        firstName: "",
      }),
    );
    expect(response.status).toBe(422);
    const error = await readError(response);
    expect(error.fieldErrors).toMatchObject({
      email: ["Enter a valid email address."],
      firstName: ["First name is required."],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed, empty and oversized JSON bodies", async () => {
    const malformed = await registerRoute(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        body: "{oops",
        headers: { "content-type": "application/json" },
      }),
    );
    expect(malformed.status).toBe(400);
    expect((await readError(malformed)).code).toBe("invalid_json");

    const oversized = await registerRoute(
      postJsonRequest("/api/auth/register", {
        ...validRegistration,
        firstName: "A".repeat(20_000),
      }),
    );
    expect(oversized.status).toBe(413);
    expect((await readError(oversized)).code).toBe("payload_too_large");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("simulates a session for non-seed emails when fallback is on", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Note: Only defined users succeed registration" }, 400),
    );
    const response = await registerRoute(
      postJsonRequest("/api/auth/register", {
        ...validRegistration,
        email: "ada@example.com",
      }),
    );
    expect(response.status).toBe(201);
    const cookieValue = response.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(cookieValue);
    expect(session?.reqresToken).toMatch(/^sim_register_/);
  });

  it("surfaces ReqRes rejections and outages without setting a cookie", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Note: Only defined users succeed registration" }, 400),
    );
    const strictRejected = await registerRoute(
      postJsonRequest("/api/auth/register", {
        ...validRegistration,
        email: "ada@example.com",
      }),
    );
    expect(strictRejected.status).toBe(400);
    expect(strictRejected.headers.get("set-cookie")).toBeNull();
    expect((await readError(strictRejected)).code).toBe("registration_rejected");

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500));
    const outage = await registerRoute(
      postJsonRequest("/api/auth/register", validRegistration),
    );
    expect(outage.status).toBe(502);
    expect((await readError(outage)).code).toBe("upstream_error");
    expect(outage.headers.get("set-cookie")).toBeNull();
  });
});

describe("POST /api/auth/login", () => {
  const credentials = { email: "eve.holt@reqres.in", password: "cityslicka" };

  it("creates a session cookie and derives the display name", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "login-token" }));
    const response = await loginRoute(postJsonRequest("/api/auth/login", credentials));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
      redirectTo: "/dashboard",
    });
    const session = await verifySessionToken(
      response.cookies.get(SESSION_COOKIE_NAME)?.value,
    );
    expect(session).toEqual({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
      reqresToken: "login-token",
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual(credentials);
  });

  it("marks the cookie Secure behind an HTTPS proxy", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "login-token" }));
    const response = await loginRoute(
      postJsonRequest("/api/auth/login", credentials, { "x-forwarded-proto": "https" }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/;\s*Secure/i);
  });

  it("validates the payload before calling ReqRes", async () => {
    const response = await loginRoute(
      postJsonRequest("/api/auth/login", { email: "not-an-email", password: "" }),
    );
    expect(response.status).toBe(422);
    const error = await readError(response);
    expect(error.fieldErrors).toEqual({
      email: ["Enter a valid email address."],
      password: ["Password is required."],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 401 for rejected credentials when fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "user not found" }, 400));
    const response = await loginRoute(
      postJsonRequest("/api/auth/login", {
        email: "nobody@example.com",
        password: "cityslicka",
      }),
    );
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await readError(response)).toEqual({
      code: "invalid_credentials",
      message: "Email or password is incorrect.",
    });
  });

  it("returns 503 when ReqRes is unreachable and fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    const response = await loginRoute(postJsonRequest("/api/auth/login", credentials));
    expect(response.status).toBe(503);
    expect((await readError(response)).code).toBe("upstream_unavailable");
  });
});

describe("POST /api/auth/logout", () => {
  it("clears the session cookie", async () => {
    const response = await logoutRoute(
      new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST" }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("GET /api/auth/session", () => {
  it("returns the public identity for a valid session cookie", async () => {
    const token = await createSessionToken({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
      reqresToken: "secret-reqres-token",
    });
    const response = await sessionRoute(
      getRequest("/api/auth/session", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const payload = await response.json();
    expect(payload).toEqual({
      authenticated: true,
      user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
    });
    expect(JSON.stringify(payload)).not.toContain("secret-reqres-token");
  });

  it("returns 401 when the cookie is missing or invalid", async () => {
    const missing = await sessionRoute(getRequest("/api/auth/session"));
    expect(missing.status).toBe(401);
    expect((await readError(missing)).code).toBe("unauthenticated");

    const forged = await sessionRoute(
      getRequest("/api/auth/session", {
        cookie: `${SESSION_COOKIE_NAME}=forged.jwt.value`,
      }),
    );
    expect(forged.status).toBe(401);
  });
});

describe("GET /api/health", () => {
  it("reports liveness and non-sensitive configuration flags", async () => {
    const response = getHealth();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const payload = await response.json();
    expect(payload).toMatchObject({
      status: "ok",
      service: "roster-backoffice",
      reqres: { baseUrlConfigured: true, apiKeyConfigured: false, fallback: true },
    });
    expect(payload.timestamp).toEqual(expect.any(String));
    expect(payload.uptimeSeconds).toEqual(expect.any(Number));
  });
});
