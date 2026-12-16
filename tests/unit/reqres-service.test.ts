// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReqResError } from "@/lib/reqres/errors";
import { REQRES_SEED_USERS } from "@/lib/reqres/seed";
import {
  createUser,
  deleteUser,
  listAllUsers,
  loginUser,
  registerUser,
  updateUser,
} from "@/lib/reqres/service";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
  });
}

const fetchMock = vi.fn();
let warn: ReturnType<typeof vi.spyOn>;

function requestAt(index = 0) {
  const [url, init] = fetchMock.mock.calls[index] as [string, RequestInit];
  return { url, init, headers: init.headers as Headers };
}

async function expectReqResError(
  promise: Promise<unknown>,
  expected: {
    code: string;
    status: number;
    message?: string | RegExp;
    upstreamStatus?: number;
  },
) {
  const failure = await promise.then(
    () => null,
    (error: unknown) => error,
  );
  expect(failure).toBeInstanceOf(ReqResError);
  const error = failure as ReqResError;
  expect(error.code).toBe(expected.code);
  expect(error.status).toBe(expected.status);
  if (typeof expected.message === "string")
    expect(error.message).toBe(expected.message);
  else if (expected.message) expect(error.message).toMatch(expected.message);
  if (expected.upstreamStatus !== undefined) {
    expect(error.upstreamStatus).toBe(expected.upstreamStatus);
  }
  return error;
}

beforeEach(() => {
  vi.stubEnv("REQRES_API_BASE_URL", "https://reqres.test/api");
  vi.stubEnv("REQRES_API_KEY", "");
  vi.stubEnv("REQRES_FALLBACK", "true");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("registerUser", () => {
  const input = {
    firstName: "Eve",
    lastName: "Holt",
    email: "eve.holt@reqres.in",
    password: "cityslicka",
  };

  it("posts to /register and returns the ReqRes token in the identity", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 4, token: "reqres-token-4" }));
    await expect(registerUser(input)).resolves.toEqual({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
      reqresToken: "reqres-token-4",
    });
    const { url, init, headers } = requestAt();
    expect(url).toBe("https://reqres.test/api/register");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "eve.holt@reqres.in",
      password: "cityslicka",
    });
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("x-api-key")).toBeNull();
  });

  it("forwards the configured x-api-key header", async () => {
    vi.stubEnv("REQRES_API_KEY", "key-123");
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 4, token: "tok" }));
    await registerUser(input);
    expect(requestAt().headers.get("x-api-key")).toBe("key-123");
  });

  it("simulates a session for demo-email rejections when fallback is enabled", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Note: Only defined users succeed registration" }, 400),
    );
    const identity = await registerUser({ ...input, email: "ada@example.com" });
    expect(identity).toMatchObject({
      email: "ada@example.com",
      firstName: "Eve",
      lastName: "Holt",
    });
    expect(identity.reqresToken).toMatch(/^sim_register_[a-f0-9]{16}$/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("REQRES_FALLBACK"));
  });

  it("surfaces the demo limitation when fallback is disabled", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Note: Only defined users succeed registration" }, 400),
    );
    const error = await expectReqResError(
      registerUser({ ...input, email: "ada@example.com" }),
      {
        code: "registration_rejected",
        status: 400,
        upstreamStatus: 400,
        message: /seed emails/,
      },
    );
    expect(error.upstreamError).toBe("Note: Only defined users succeed registration");
  });

  it("simulates success when ReqRes is unreachable and fallback is on", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const identity = await registerUser(input);
    expect(identity.reqresToken).toMatch(/^sim_register_/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("network failure"));
  });

  it("returns 503 when ReqRes is unreachable and fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expectReqResError(registerUser(input), {
      code: "upstream_unavailable",
      status: 503,
    });
  });

  it("does not mask upstream server errors or missing tokens", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500));
    await expectReqResError(registerUser(input), {
      code: "upstream_error",
      status: 502,
      upstreamStatus: 500,
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 4 }));
    await expectReqResError(registerUser(input), {
      code: "upstream_error",
      status: 502,
    });
  });
});

describe("loginUser", () => {
  it("logs in and derives display names from the email", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "login-token" }));
    await expect(
      loginUser({ email: "eve.holt@reqres.in", password: "cityslicka" }),
    ).resolves.toEqual({
      email: "eve.holt@reqres.in",
      firstName: "Eve",
      lastName: "Holt",
      reqresToken: "login-token",
    });
    const { url, init } = requestAt();
    expect(url).toBe("https://reqres.test/api/login");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "eve.holt@reqres.in",
      password: "cityslicka",
    });
  });

  it("simulates a session for rejected credentials when fallback is enabled", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "user not found" }, 400));
    const identity = await loginUser({
      email: "ada.lovelace@example.com",
      password: "secret",
    });
    expect(identity).toMatchObject({
      email: "ada.lovelace@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
    });
    expect(identity.reqresToken).toMatch(/^sim_login_/);
  });

  it("rejects with invalid_credentials when fallback is disabled", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "user not found" }, 400));
    await expectReqResError(
      loginUser({ email: "nobody@example.com", password: "secret" }),
      {
        code: "invalid_credentials",
        status: 401,
        message: "Email or password is incorrect.",
        upstreamStatus: 400,
      },
    );
  });

  it("handles transport failures with and without fallback", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    const simulated = await loginUser({
      email: "eve.holt@reqres.in",
      password: "cityslicka",
    });
    expect(simulated.reqresToken).toMatch(/^sim_login_/);

    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expectReqResError(
      loginUser({ email: "eve.holt@reqres.in", password: "cityslicka" }),
      { code: "upstream_unavailable", status: 503 },
    );
  });

  it("does not mask upstream errors or missing tokens", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "oops" }, 500));
    await expectReqResError(loginUser({ email: "eve.holt@reqres.in", password: "x" }), {
      code: "upstream_error",
      status: 502,
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({}));
    await expectReqResError(loginUser({ email: "eve.holt@reqres.in", password: "x" }), {
      code: "upstream_error",
      status: 502,
    });
  });
});

describe("listAllUsers", () => {
  const pageOne = {
    page: 1,
    per_page: 2,
    total: 3,
    total_pages: 2,
    data: [
      {
        id: 1,
        email: "george.bluth@reqres.in",
        first_name: "George",
        last_name: "Bluth",
        avatar: "https://reqres.in/img/faces/1-image.jpg",
      },
      {
        id: 2,
        email: "janet.weaver@reqres.in",
        first_name: "Janet",
        last_name: "Weaver",
      },
    ],
  };
  const pageTwo = {
    page: 2,
    per_page: 2,
    total: 3,
    total_pages: 2,
    data: [
      {
        id: 2,
        email: "janet.weaver@reqres.in",
        first_name: "Janet",
        last_name: "Weaver",
      },
      {
        id: 3,
        email: "emma.wong@reqres.in",
        first_name: "Emma",
        last_name: "Wong",
        avatar: "",
      },
    ],
  };

  it("reads every page with the bearer token and flattens the result", async () => {
    vi.stubEnv("REQRES_API_KEY", "key-123");
    fetchMock
      .mockResolvedValueOnce(jsonResponse(pageOne))
      .mockResolvedValueOnce(jsonResponse(pageTwo));

    const users = await listAllUsers("user-token");

    expect(users).toEqual([
      {
        id: "1",
        email: "george.bluth@reqres.in",
        firstName: "George",
        lastName: "Bluth",
        avatar: "https://reqres.in/img/faces/1-image.jpg",
      },
      {
        id: "2",
        email: "janet.weaver@reqres.in",
        firstName: "Janet",
        lastName: "Weaver",
        avatar: null,
      },
      {
        id: "3",
        email: "emma.wong@reqres.in",
        firstName: "Emma",
        lastName: "Wong",
        avatar: null,
      },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const index of [0, 1]) {
      const { url, init, headers } = requestAt(index);
      expect(init.method).toBe("GET");
      expect(headers.get("authorization")).toBe("Bearer user-token");
      expect(headers.get("x-api-key")).toBe("key-123");
      expect(url).toMatch(/\/users\?page=[12]$/);
    }
    expect(requestAt(0).url).toBe("https://reqres.test/api/users?page=1");
    expect(requestAt(1).url).toBe("https://reqres.test/api/users?page=2");
    expect(fetchMock.mock.calls[0]?.[1]).toBeDefined();
  });

  it("makes a single request when there is only one page", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        page: 1,
        per_page: 6,
        total: 1,
        total_pages: 0,
        data: [
          {
            id: 9,
            email: "tobias.funke@reqres.in",
            first_name: "Tobias",
            last_name: "Funke",
          },
        ],
      }),
    );
    const users = await listAllUsers("token");
    expect(users).toHaveLength(1);
    expect(users[0]?.id).toBe("9");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the bundled seed directory when ReqRes fails and fallback is on", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "down" }, 500));
    const users = await listAllUsers("token");
    expect(users).toEqual(REQRES_SEED_USERS);
    expect(users).toHaveLength(12);
    expect(users).not.toBe(REQRES_SEED_USERS);
    expect(warn).toHaveBeenCalled();

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(listAllUsers("token")).resolves.toHaveLength(12);
  });

  it("falls back to seed users when a later page fails", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(pageOne))
      .mockResolvedValueOnce(jsonResponse({ error: "oops" }, 502));
    await expect(listAllUsers("token")).resolves.toEqual(REQRES_SEED_USERS);
  });

  it("surfaces failures when fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "down" }, 500));
    await expectReqResError(listAllUsers("token"), {
      code: "upstream_error",
      status: 502,
      upstreamStatus: 500,
    });

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expectReqResError(listAllUsers("token"), {
      code: "upstream_unavailable",
      status: 503,
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({ data: "not-a-list" }));
    await expectReqResError(listAllUsers("token"), {
      code: "upstream_error",
      status: 502,
    });
  });
});

describe("createUser", () => {
  const input = { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" };

  it("posts a snake_case payload and maps the created resource", async () => {
    vi.stubEnv("REQRES_API_KEY", "write-key");
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { id: "101", email: "ada@example.com", createdAt: "2026-01-01T00:00:00.000Z" },
        201,
      ),
    );
    await expect(createUser("session-token", input)).resolves.toEqual({
      id: "101",
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      avatar: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    const { url, init, headers } = requestAt();
    expect(url).toBe("https://reqres.test/api/users");
    expect(init.method).toBe("POST");
    expect(headers.get("authorization")).toBe("Bearer session-token");
    expect(headers.get("x-api-key")).toBe("write-key");
    expect(JSON.parse(String(init.body))).toEqual({
      first_name: "Ada",
      last_name: "Lovelace",
      email: "ada@example.com",
    });
  });

  it("generates a local id when ReqRes omits one", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 201));
    const created = await createUser("token", input);
    expect(created.id).toMatch(/^local-[a-f0-9]{16}$/);
    expect(created.createdAt).toEqual(expect.any(String));
  });

  it("simulates the write when the API key is missing and fallback is on", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    const created = await createUser("token", input);
    expect(created.id).toMatch(/^sim-[a-f0-9]{16}$/);
    expect(created).toMatchObject({ ...input, avatar: null });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("REQRES_FALLBACK"));

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "forbidden" }, 403));
    await expect(createUser("token", input)).resolves.toMatchObject(input);
  });

  it("rejects without an API key when fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expectReqResError(createUser("token", input), {
      code: "upstream_rejected",
      status: 502,
      upstreamStatus: 401,
      message: /REQRES_API_KEY/,
    });
  });

  it("handles transport failures and unexpected upstream errors", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(createUser("token", input)).resolves.toMatchObject(input);

    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expectReqResError(createUser("token", input), {
      code: "upstream_unavailable",
      status: 503,
    });

    vi.stubEnv("REQRES_FALLBACK", "true");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500));
    await expectReqResError(createUser("token", input), {
      code: "upstream_error",
      status: 502,
    });
  });
});

describe("updateUser", () => {
  const input = { firstName: "Ada", lastName: "Byron", email: "ada@example.com" };

  it("updates through PUT and encodes the id", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        first_name: "Ada",
        last_name: "Byron",
        email: "ada@example.com",
        updatedAt: "2026-01-02T00:00:00.000Z",
      }),
    );
    await expect(updateUser("token", "user 7", input)).resolves.toEqual({
      id: "user 7",
      ...input,
      avatar: null,
    });
    const { url, init, headers } = requestAt();
    expect(url).toBe("https://reqres.test/api/users/user%207");
    expect(init.method).toBe("PUT");
    expect(headers.get("authorization")).toBe("Bearer token");
    expect(JSON.parse(String(init.body))).toEqual({
      first_name: "Ada",
      last_name: "Byron",
      email: "ada@example.com",
    });
  });

  it("simulates updates that ReqRes cannot serve when fallback is on", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expect(updateUser("token", "7", input)).resolves.toMatchObject({
      id: "7",
      ...input,
    });

    // Locally created users do not exist in ReqRes, so a 404 is also simulated.
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "not found" }, 404));
    await expect(updateUser("token", "sim-123", input)).resolves.toMatchObject({
      id: "sim-123",
      ...input,
    });

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(updateUser("token", "7", input)).resolves.toMatchObject(input);
  });

  it("surfaces rejections and missing users when fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expectReqResError(updateUser("token", "7", input), {
      code: "upstream_rejected",
      status: 502,
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "not found" }, 404));
    await expectReqResError(updateUser("token", "999", input), {
      code: "not_found",
      status: 404,
      message: /no longer exists/,
    });

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expectReqResError(updateUser("token", "7", input), {
      code: "upstream_unavailable",
      status: 503,
    });
  });

  it("does not mask unexpected upstream errors", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "bad request" }, 400));
    await expectReqResError(updateUser("token", "7", input), {
      code: "upstream_error",
      status: 502,
      upstreamStatus: 400,
    });
  });
});

describe("deleteUser", () => {
  it("deletes through DELETE with the bearer token", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(deleteUser("token", "4")).resolves.toBeUndefined();
    const { url, init, headers } = requestAt();
    expect(url).toBe("https://reqres.test/api/users/4");
    expect(init.method).toBe("DELETE");
    expect(headers.get("authorization")).toBe("Bearer token");
    expect(init.body).toBeUndefined();
  });

  it("simulates deletes ReqRes cannot serve when fallback is on", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expect(deleteUser("token", "4")).resolves.toBeUndefined();

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "not found" }, 404));
    await expect(deleteUser("token", "sim-1")).resolves.toBeUndefined();

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(deleteUser("token", "4")).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it("surfaces rejections and missing users when fallback is off", async () => {
    vi.stubEnv("REQRES_FALLBACK", "false");
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "missing_api_key" }, 401));
    await expectReqResError(deleteUser("token", "4"), {
      code: "upstream_rejected",
      status: 502,
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "not found" }, 404));
    await expectReqResError(deleteUser("token", "404"), {
      code: "not_found",
      status: 404,
    });

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expectReqResError(deleteUser("token", "4"), {
      code: "upstream_unavailable",
      status: 503,
    });
  });

  it("does not mask unexpected upstream errors", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500));
    await expectReqResError(deleteUser("token", "4"), {
      code: "upstream_error",
      status: 502,
    });
  });
});
