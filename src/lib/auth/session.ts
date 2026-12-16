import { SignJWT, jwtVerify } from "jose";
import type { SessionIdentity } from "@/lib/reqres/types";
import type { PublicUser } from "./types";

export type { PublicUser };

export const SESSION_COOKIE_NAME = "roster_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const SESSION_ISSUER = "roster-backoffice";
const SESSION_AUDIENCE = "roster-session";
const MIN_SECRET_LENGTH = 32;
const DEV_FALLBACK_SECRET =
  "roster-development-session-secret-do-not-use-in-production";

const encoder = new TextEncoder();

let ephemeralSecret: Uint8Array | null = null;
let warnedAboutEphemeralSecret = false;

/**
 * Resolves the HS256 signing key.
 * - `SESSION_SECRET` of at least 32 characters is always used.
 * - In production, a missing/short secret produces a per-process random key
 *   (sessions stop working after a restart) plus a warning.
 * - In development/test a fixed local secret keeps hot reloads signed in.
 */
export function getSessionSecret(
  env: Partial<Record<string, string | undefined>> = process.env,
): Uint8Array {
  const configured = env.SESSION_SECRET?.trim();
  if (configured && configured.length >= MIN_SECRET_LENGTH) {
    return encoder.encode(configured);
  }
  if (env.NODE_ENV === "production") {
    if (!ephemeralSecret) {
      ephemeralSecret = crypto.getRandomValues(new Uint8Array(48));
    }
    if (!warnedAboutEphemeralSecret) {
      warnedAboutEphemeralSecret = true;
      console.warn(
        "[auth] SESSION_SECRET is missing or shorter than 32 characters. Using an ephemeral signing key; sessions will not survive a server restart.",
      );
    }
    return ephemeralSecret;
  }
  return encoder.encode(DEV_FALLBACK_SECRET);
}

export interface CreateSessionOptions {
  maxAgeSeconds?: number;
}

/** Signs a compact JWT carrying the public identity and the server-only ReqRes token. */
export async function createSessionToken(
  identity: SessionIdentity,
  options: CreateSessionOptions = {},
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const maxAge = options.maxAgeSeconds ?? SESSION_MAX_AGE_SECONDS;
  return new SignJWT({
    email: identity.email,
    firstName: identity.firstName,
    lastName: identity.lastName,
    reqresToken: identity.reqresToken,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(identity.email)
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + maxAge)
    .sign(getSessionSecret());
}

/** Verifies signature, issuer, audience and expiry. Returns null for anything invalid. */
export async function verifySessionToken(
  token: string | null | undefined,
): Promise<SessionIdentity | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });
    const { email, firstName, lastName, reqresToken } = payload;
    if (
      typeof email !== "string" ||
      email.length === 0 ||
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof reqresToken !== "string" ||
      reqresToken.length === 0
    ) {
      return null;
    }
    return { email, firstName, lastName, reqresToken };
  } catch {
    return null;
  }
}

/** Cookies are only marked Secure when the original request came over HTTPS. */
export function shouldUseSecureCookies(
  request: Pick<Request, "url" | "headers">,
): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) return forwarded === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export interface SessionCookieOptions {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
}

export function sessionCookieOptions(
  request: Pick<Request, "url" | "headers">,
  maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS,
): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(request),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function clearSessionCookieOptions(
  request: Pick<Request, "url" | "headers">,
): SessionCookieOptions {
  return sessionCookieOptions(request, 0);
}

/** Strips the ReqRes token before identity data leaves the server. */
export function toPublicUser(identity: SessionIdentity): PublicUser {
  return {
    email: identity.email,
    firstName: identity.firstName,
    lastName: identity.lastName,
  };
}
