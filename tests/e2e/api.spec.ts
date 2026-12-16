import { expect, test, type APIRequestContext } from "@playwright/test";

const MOCK_REQRES_URL = `http://127.0.0.1:${process.env.E2E_MOCK_REQRES_PORT ?? 4010}`;

const SEED_ACCOUNT = {
  email: "eve.holt@reqres.in",
  password: "cityslicka",
};

const VALID_REGISTRATION = {
  firstName: "Eve",
  lastName: "Holt",
  email: "eve.holt@reqres.in",
  password: "cityslicka",
  confirmPassword: "cityslicka",
};

interface MockRequestEntry {
  method: string;
  path: string;
  query: Record<string, string>;
  authorization: string | null;
  hasApiKey: boolean;
  body: Record<string, unknown>;
}

async function mockRequests(request: APIRequestContext): Promise<MockRequestEntry[]> {
  const response = await request.get(`${MOCK_REQRES_URL}/__requests`);
  const payload = (await response.json()) as { requests: MockRequestEntry[] };
  return payload.requests;
}

async function readError(response: { json(): Promise<unknown> }) {
  const payload = (await response.json()) as {
    error: { code: string; message: string; fieldErrors?: Record<string, string[]> };
  };
  return payload.error;
}

test.describe("GET /api/health", () => {
  test("reports liveness and non-sensitive ReqRes configuration flags", async ({
    request,
  }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");

    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      status: "ok",
      service: "roster-backoffice",
      reqres: { baseUrlConfigured: true, apiKeyConfigured: true, fallback: false },
    });
    expect(body.timestamp).toEqual(expect.any(String));
    expect(body.uptimeSeconds).toEqual(expect.any(Number));
    expect(JSON.stringify(body)).not.toContain("e2e-api-key");
  });
});

test.describe("POST /api/auth/register", () => {
  test("rejects a mismatched password pair with 422 before calling ReqRes", async ({
    request,
  }) => {
    const email = `mismatch-${Date.now()}@example.com`;
    const response = await request.post("/api/auth/register", {
      data: { ...VALID_REGISTRATION, email, confirmPassword: "something-else" },
    });

    expect(response.status()).toBe(422);
    expect(response.headers()["set-cookie"]).toBeUndefined();
    const error = await readError(response);
    expect(error.code).toBe("validation_error");
    expect(error.fieldErrors?.confirmPassword).toEqual(["Passwords do not match."]);

    const log = await mockRequests(request);
    expect(log.some((entry) => entry.body.email === email)).toBe(false);
  });

  test("returns field errors for invalid payloads without calling ReqRes", async ({
    request,
  }) => {
    const email = `invalid-${Date.now()}@example.com`;
    const response = await request.post("/api/auth/register", {
      data: { ...VALID_REGISTRATION, email, firstName: "", password: "short" },
    });

    expect(response.status()).toBe(422);
    const error = await readError(response);
    expect(error.code).toBe("validation_error");
    expect(error.fieldErrors).toMatchObject({
      firstName: ["First name is required."],
      password: ["Password must be at least 8 characters."],
    });

    const log = await mockRequests(request);
    expect(log.some((entry) => entry.body.email === email)).toBe(false);
  });

  test("rejects malformed JSON with 400", async ({ request }) => {
    const response = await request.post("/api/auth/register", {
      headers: { "content-type": "application/json" },
      data: Buffer.from("{not-json", "utf8"),
    });
    expect(response.status()).toBe(400);
    expect((await readError(response)).code).toBe("invalid_json");
  });

  test("registers a seed account, exposes a safe session, and logs out", async ({
    request,
  }) => {
    const response = await request.post("/api/auth/register", {
      data: VALID_REGISTRATION,
    });

    expect(response.status()).toBe(201);
    await expect(response.json()).resolves.toEqual({
      user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
      redirectTo: "/dashboard",
    });

    const setCookie = response.headers()["set-cookie"] ?? "";
    expect(setCookie).toContain("roster_session=");
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).not.toMatch(/;\s*Secure/i);

    const registerLog = await mockRequests(request);
    expect(
      registerLog.some(
        (entry) =>
          entry.method === "POST" &&
          entry.path === "/api/register" &&
          entry.body.email === "eve.holt@reqres.in" &&
          entry.body.password === "[redacted]",
      ),
    ).toBe(true);

    const session = await request.get("/api/auth/session");
    expect(session.status()).toBe(200);
    expect(session.headers()["cache-control"]).toBe("no-store");
    const sessionBody = await session.text();
    const parsedSession = JSON.parse(sessionBody) as {
      authenticated: boolean;
      user: Record<string, unknown>;
    };
    expect(parsedSession.authenticated).toBe(true);
    expect(parsedSession.user).toEqual({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
    });
    expect(sessionBody).not.toContain("e2e-token");
    expect(sessionBody).not.toContain("reqresToken");

    const logout = await request.post("/api/auth/logout", { data: {} });
    expect(logout.status()).toBe(200);
    await expect(logout.json()).resolves.toEqual({ ok: true });
    expect(logout.headers()["set-cookie"]).toContain("roster_session=;");
    expect(logout.headers()["set-cookie"]).toContain("Max-Age=0");

    const afterLogout = await request.get("/api/auth/session");
    expect(afterLogout.status()).toBe(401);
    expect((await readError(afterLogout)).code).toBe("unauthenticated");
  });

  test("surfaces a strict-mode ReqRes rejection for non-seed emails", async ({
    request,
  }) => {
    const email = `ada-${Date.now()}@example.com`;
    const response = await request.post("/api/auth/register", {
      data: { ...VALID_REGISTRATION, email },
    });

    expect(response.status()).toBe(400);
    expect(response.headers()["set-cookie"]).toBeUndefined();
    const error = await readError(response);
    expect(error.code).toBe("registration_rejected");
    expect(error.message).toContain("Use the demo account");
  });
});

test.describe("POST /api/auth/login", () => {
  test("signs in a seed account and never returns the ReqRes token", async ({
    request,
  }) => {
    const response = await request.post("/api/auth/login", { data: SEED_ACCOUNT });

    expect(response.status()).toBe(200);
    const raw = await response.text();
    expect(raw).not.toContain("e2e-token");
    expect(raw).not.toContain("reqresToken");
    expect(JSON.parse(raw)).toEqual({
      user: { email: "eve.holt@reqres.in", firstName: "Eve", lastName: "Holt" },
      redirectTo: "/dashboard",
    });

    const setCookie = response.headers()["set-cookie"] ?? "";
    expect(setCookie).toContain("roster_session=");
    expect(setCookie.toLowerCase()).toContain("httponly");

    const log = await mockRequests(request);
    expect(
      log.some(
        (entry) =>
          entry.method === "POST" &&
          entry.path === "/api/login" &&
          entry.body.email === SEED_ACCOUNT.email &&
          entry.body.password === "[redacted]",
      ),
    ).toBe(true);
  });

  test("returns 401 with a clear message for rejected credentials", async ({
    request,
  }) => {
    const response = await request.post("/api/auth/login", {
      data: { email: "nobody@example.com", password: "cityslicka" },
    });

    expect(response.status()).toBe(401);
    expect(response.headers()["set-cookie"]).toBeUndefined();
    await expect(readError(response)).resolves.toEqual({
      code: "invalid_credentials",
      message: "Email or password is incorrect.",
    });
  });

  test("validates the payload before calling ReqRes", async ({ request }) => {
    const email = `login-invalid-${Date.now()}@example.com`;
    const response = await request.post("/api/auth/login", {
      data: { email, password: "" },
    });

    expect(response.status()).toBe(422);
    const error = await readError(response);
    expect(error.code).toBe("validation_error");
    expect(error.fieldErrors).toEqual({ password: ["Password is required."] });

    const log = await mockRequests(request);
    expect(log.some((entry) => entry.body.email === email)).toBe(false);
  });
});
