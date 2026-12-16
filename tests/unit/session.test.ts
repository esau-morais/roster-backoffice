// @vitest-environment node
import { SignJWT } from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearSessionCookieOptions,
  createSessionToken,
  getSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  sessionCookieOptions,
  shouldUseSecureCookies,
  toPublicUser,
  verifySessionToken,
} from "@/lib/auth/session";
import type { SessionIdentity } from "@/lib/reqres/types";

const SECRET = "unit-test-session-secret-0123456789-abcdefghijklmnop";

const identity: SessionIdentity = {
  email: "eve.holt@reqres.in",
  firstName: "Eve",
  lastName: "Holt",
  reqresToken: "reqres-token-4",
};

function withSecret<T>(secret: string, run: () => Promise<T> | T): Promise<T> | T {
  const previous = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = secret;
  const restore = () => {
    if (previous === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previous;
  };
  try {
    const result = run();
    if (result instanceof Promise) return result.finally(restore);
    restore();
    return result;
  } catch (error) {
    restore();
    throw error;
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getSessionSecret", () => {
  it("uses a configured secret of at least 32 characters", () => {
    const secret = getSessionSecret({ SESSION_SECRET: SECRET });
    expect(new TextDecoder().decode(secret)).toBe(SECRET);
  });

  it("uses a deterministic development fallback outside production", () => {
    const first = getSessionSecret({ NODE_ENV: "development" });
    const second = getSessionSecret({ NODE_ENV: "test", SESSION_SECRET: "too-short" });
    expect(first).toEqual(second);
    expect(new TextDecoder().decode(first).length).toBeGreaterThanOrEqual(32);
  });

  it("throws in production when the secret is missing or too short", () => {
    expect(() => getSessionSecret({ NODE_ENV: "production" })).toThrow(
      /SESSION_SECRET/,
    );
    expect(() =>
      getSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "short" }),
    ).toThrow(/SESSION_SECRET/);
    expect(() =>
      getSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "   " }),
    ).toThrow(/SESSION_SECRET/);
  });

  it("accepts a valid secret in production", () => {
    const secret = getSessionSecret({ NODE_ENV: "production", SESSION_SECRET: SECRET });
    expect(new TextDecoder().decode(secret)).toBe(SECRET);
  });
});

describe("session tokens", () => {
  it("round-trips the identity including the server-only ReqRes token", async () => {
    const token = await withSecret(SECRET, () => createSessionToken(identity));
    expect(token.split(".")).toHaveLength(3);
    const verified = await withSecret(SECRET, () => verifySessionToken(token));
    expect(verified).toEqual(identity);
  });

  it("rejects malformed, missing and tampered tokens", async () => {
    const token = await withSecret(SECRET, () => createSessionToken(identity));
    const [header, payload, signature] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(payload!, "base64url").toString()),
        firstName: "Mallory",
      }),
    ).toString("base64url");
    const tamperedSignature = `${signature!.slice(0, -2)}${signature!.endsWith("A") ? "BB" : "AA"}`;

    expect(await verifySessionToken(null)).toBeNull();
    expect(await verifySessionToken("")).toBeNull();
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
    expect(
      await withSecret(SECRET, () =>
        verifySessionToken(`${header}.${tamperedPayload}.${signature}`),
      ),
    ).toBeNull();
    expect(
      await withSecret(SECRET, () =>
        verifySessionToken(`${header}.${payload}.${tamperedSignature}`),
      ),
    ).toBeNull();
  });

  it("rejects expired tokens", async () => {
    const token = await withSecret(SECRET, () =>
      createSessionToken(identity, { maxAgeSeconds: -60 }),
    );
    expect(await withSecret(SECRET, () => verifySessionToken(token))).toBeNull();
  });

  it("fails loudly instead of returning null when production has no secret", async () => {
    const token = await withSecret(SECRET, () => createSessionToken(identity));
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "");
    try {
      await expect(verifySessionToken(token)).rejects.toThrow(/SESSION_SECRET/);
      await expect(createSessionToken(identity)).rejects.toThrow(/SESSION_SECRET/);
      expect(await verifySessionToken(null)).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("rejects tokens signed with a different secret", async () => {
    const token = await withSecret(SECRET, () => createSessionToken(identity));
    expect(
      await withSecret("another-session-secret-another-session-secret-0000", () =>
        verifySessionToken(token),
      ),
    ).toBeNull();
  });

  it("rejects tokens that lack required claims", async () => {
    const incomplete = await withSecret(SECRET, async () =>
      new SignJWT({ email: identity.email, firstName: "Eve", lastName: "Holt" })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(identity.email)
        .setIssuer("roster-backoffice")
        .setAudience("roster-session")
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(getSessionSecret()),
    );
    expect(await withSecret(SECRET, () => verifySessionToken(incomplete))).toBeNull();
  });

  it("strips the ReqRes token from the public user", () => {
    expect(toPublicUser(identity)).toEqual({
      email: identity.email,
      firstName: "Eve",
      lastName: "Holt",
    });
    expect(toPublicUser(identity)).not.toHaveProperty("reqresToken");
  });
});

describe("session cookie options", () => {
  it("marks cookies Secure only for HTTPS requests", () => {
    const http = new Request("http://localhost:3000/sign-in");
    const https = new Request("https://roster.example.com/sign-in");
    const proxiedHttps = new Request("http://internal:3000/sign-in", {
      headers: { "x-forwarded-proto": "https, http" },
    });
    const proxiedHttp = new Request("https://internal:3000/sign-in", {
      headers: { "x-forwarded-proto": "http" },
    });

    expect(shouldUseSecureCookies(http)).toBe(false);
    expect(shouldUseSecureCookies(https)).toBe(true);
    expect(shouldUseSecureCookies(proxiedHttps)).toBe(true);
    expect(shouldUseSecureCookies(proxiedHttp)).toBe(false);
  });

  it("builds httpOnly lax cookie options with a seven day lifetime", () => {
    const request = new Request("http://localhost/api/auth/login");
    expect(sessionCookieOptions(request)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    expect(sessionCookieOptions(request, 60).maxAge).toBe(60);
    expect(clearSessionCookieOptions(request).maxAge).toBe(0);
    expect(
      sessionCookieOptions(new Request("https://roster.example.com/api/auth/login"))
        .secure,
    ).toBe(true);
  });

  it("uses the roster_session cookie name", () => {
    expect(SESSION_COOKIE_NAME).toBe("roster_session");
    expect(SESSION_MAX_AGE_SECONDS).toBe(60 * 60 * 24 * 7);
  });
});
