import { namesFromEmail } from "@/lib/utils";
import { reqResRequest, upstreamErrorMessage, type ReqResResult } from "./client";
import { getReqResConfig } from "./config";
import { ReqResError, ReqResTransportError } from "./errors";
import { REQRES_SEED_USERS } from "./seed";
import type {
  CreateUserInput,
  DirectoryUser,
  ReqResListResponse,
  ReqResUser,
  SessionIdentity,
  UpdateUserInput,
} from "./types";

const MAX_DIRECTORY_PAGES = 50;

function randomId(): string {
  return globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

function simulatedToken(kind: "register" | "login"): string {
  return `sim_${kind}_${randomId()}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function tokenFrom(body: unknown): string | null {
  const record = asRecord(body);
  return record && typeof record.token === "string" && record.token.length > 0
    ? record.token
    : null;
}

function asListResponse(body: unknown): ReqResListResponse | null {
  const record = asRecord(body);
  if (!record || !Array.isArray(record.data)) return null;
  return {
    page: typeof record.page === "number" ? record.page : 1,
    per_page:
      typeof record.per_page === "number" ? record.per_page : record.data.length,
    total: typeof record.total === "number" ? record.total : record.data.length,
    total_pages: typeof record.total_pages === "number" ? record.total_pages : 1,
    data: record.data.filter((item): item is ReqResUser => asRecord(item) !== null),
  };
}

function toDirectoryUser(user: ReqResUser): DirectoryUser {
  return {
    id: String(user.id),
    email: String(user.email ?? ""),
    firstName: String(user.first_name ?? ""),
    lastName: String(user.last_name ?? ""),
    avatar:
      typeof user.avatar === "string" && user.avatar.length > 0 ? user.avatar : null,
  };
}

function isAuthRejection(result: ReqResResult): boolean {
  return result.status === 400 || result.status === 401;
}

function isWriteLimitation(result: ReqResResult): boolean {
  return result.status === 401 || result.status === 403;
}

function unexpected(operation: string, result: ReqResResult): ReqResError {
  console.warn(
    `[reqres] ${operation} returned an unexpected ${result.status} response`,
  );
  return new ReqResError({
    code: "upstream_error",
    status: 502,
    message: "The user service returned an unexpected response. Please try again.",
    upstreamStatus: result.status,
    upstreamError: upstreamErrorMessage(result.body),
  });
}

function transportFailure(operation: string, error: unknown): ReqResError {
  console.error(`[reqres] ${operation} failed at the transport layer`, error);
  return new ReqResError({
    code: "upstream_unavailable",
    status: 503,
    message: "We couldn't reach the user service. Check your connection and try again.",
  });
}

function writeRejected(operation: string, result: ReqResResult): ReqResError {
  console.warn(`[reqres] ${operation} was rejected with ${result.status}`);
  return new ReqResError({
    code: "upstream_rejected",
    status: 502,
    message:
      "The user service rejected this change. Writes on the ReqRes demo API need REQRES_API_KEY to be configured, or REQRES_FALLBACK enabled.",
    upstreamStatus: result.status,
    upstreamError: upstreamErrorMessage(result.body),
  });
}

function simulatedUser(
  id: string,
  input: CreateUserInput,
  createdAt?: string,
): DirectoryUser {
  return {
    id,
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    avatar: null,
    ...(createdAt ? { createdAt } : {}),
  };
}

function warnFallback(operation: string, detail: string): void {
  console.warn(
    `[reqres] ${operation}: ${detail}. Simulating success because REQRES_FALLBACK is enabled.`,
  );
}

export interface RegisterUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * POST /register. Returns the session identity with the ReqRes token.
 * When fallback is enabled, emails outside ReqRes's seed list still succeed
 * with a simulated token, matching the brief's "assume calls succeed" rule.
 */
export async function registerUser(input: RegisterUserInput): Promise<SessionIdentity> {
  const config = getReqResConfig();
  const identity = {
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
  };

  try {
    const result = await reqResRequest("/register", {
      method: "POST",
      body: { email: input.email, password: input.password },
    });
    const token = tokenFrom(result.body);
    if (result.ok && token) {
      return { ...identity, reqresToken: token };
    }
    if (isAuthRejection(result)) {
      if (config.fallback) {
        warnFallback(
          "register",
          `upstream returned ${result.status} (${upstreamErrorMessage(result.body) || "rejected"})`,
        );
        return { ...identity, reqresToken: simulatedToken("register") };
      }
      throw new ReqResError({
        code: "registration_rejected",
        status: 400,
        message:
          "We couldn't create an account with those details. The public ReqRes demo only accepts its seed emails.",
        upstreamStatus: result.status,
        upstreamError: upstreamErrorMessage(result.body),
      });
    }
    throw unexpected("register", result);
  } catch (error) {
    if (error instanceof ReqResError) throw error;
    if (error instanceof ReqResTransportError && config.fallback) {
      warnFallback("register", error.message);
      return { ...identity, reqresToken: simulatedToken("register") };
    }
    throw transportFailure("register", error);
  }
}

export interface LoginUserInput {
  email: string;
  password: string;
}

/**
 * POST /login. ReqRes only returns a token, so the display name is derived from
 * the email local part (e.g. `eve.holt@reqres.in` becomes Eve Holt).
 */
export async function loginUser(input: LoginUserInput): Promise<SessionIdentity> {
  const config = getReqResConfig();
  const { firstName, lastName } = namesFromEmail(input.email);
  const identity = { email: input.email, firstName, lastName };

  try {
    const result = await reqResRequest("/login", {
      method: "POST",
      body: { email: input.email, password: input.password },
    });
    const token = tokenFrom(result.body);
    if (result.ok && token) {
      return { ...identity, reqresToken: token };
    }
    if (isAuthRejection(result)) {
      if (config.fallback) {
        warnFallback(
          "login",
          `upstream returned ${result.status} (${upstreamErrorMessage(result.body) || "rejected"})`,
        );
        return { ...identity, reqresToken: simulatedToken("login") };
      }
      throw new ReqResError({
        code: "invalid_credentials",
        status: 401,
        message: "Email or password is incorrect.",
        upstreamStatus: result.status,
        upstreamError: upstreamErrorMessage(result.body),
      });
    }
    throw unexpected("login", result);
  } catch (error) {
    if (error instanceof ReqResError) throw error;
    if (error instanceof ReqResTransportError && config.fallback) {
      warnFallback("login", error.message);
      return { ...identity, reqresToken: simulatedToken("login") };
    }
    throw transportFailure("login", error);
  }
}

/**
 * Reads every page of GET /users, forwarding the caller's session token as
 * `Authorization: Bearer <token>`. Falls back to the bundled seed directory
 * when fallback is enabled and ReqRes cannot be read.
 */
export async function listAllUsers(token: string): Promise<DirectoryUser[]> {
  const config = getReqResConfig();
  try {
    const first = await reqResRequest("/users?page=1", { token });
    const firstPage = first.ok ? asListResponse(first.body) : null;
    if (!firstPage) throw unexpected("list users", first);

    const totalPages = Math.min(
      Math.max(firstPage.total_pages, 1),
      MAX_DIRECTORY_PAGES,
    );
    const remaining = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        reqResRequest(`/users?page=${index + 2}`, { token }),
      ),
    );

    const pages = [firstPage];
    for (const [index, result] of remaining.entries()) {
      const page = result.ok ? asListResponse(result.body) : null;
      if (!page) throw unexpected(`list users page ${index + 2}`, result);
      pages.push(page);
    }

    const seen = new Map<string, DirectoryUser>();
    for (const page of pages) {
      for (const raw of page.data) {
        const user = toDirectoryUser(raw);
        if (!seen.has(user.id)) seen.set(user.id, user);
      }
    }
    return [...seen.values()];
  } catch (error) {
    if (
      config.fallback &&
      (error instanceof ReqResError || error instanceof ReqResTransportError)
    ) {
      warnFallback("list users", error.message);
      return REQRES_SEED_USERS.map((user) => ({ ...user }));
    }
    if (error instanceof ReqResError) throw error;
    throw transportFailure("list users", error);
  }
}

/** POST /users. Requires the ReqRes API key; falls back to a simulated record. */
export async function createUser(
  token: string,
  input: CreateUserInput,
): Promise<DirectoryUser> {
  const config = getReqResConfig();
  const payload = {
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
  };

  try {
    const result = await reqResRequest("/users", {
      method: "POST",
      token,
      body: payload,
    });
    if (result.ok) {
      const body = asRecord(result.body);
      const rawId = body?.id;
      const id =
        typeof rawId === "string" || typeof rawId === "number"
          ? String(rawId)
          : `local-${randomId()}`;
      const createdAt =
        typeof body?.createdAt === "string" ? body.createdAt : new Date().toISOString();
      return simulatedUser(id, input, createdAt);
    }
    if (isWriteLimitation(result)) {
      if (config.fallback) {
        warnFallback(
          "create user",
          `upstream returned ${result.status} (${upstreamErrorMessage(result.body) || "rejected"})`,
        );
        return simulatedUser(`sim-${randomId()}`, input, new Date().toISOString());
      }
      throw writeRejected("create user", result);
    }
    throw unexpected("create user", result);
  } catch (error) {
    if (error instanceof ReqResError) throw error;
    if (error instanceof ReqResTransportError && config.fallback) {
      warnFallback("create user", error.message);
      return simulatedUser(`sim-${randomId()}`, input, new Date().toISOString());
    }
    throw transportFailure("create user", error);
  }
}

/** PUT /users/:id. Requires the ReqRes API key; falls back to a simulated update. */
export async function updateUser(
  token: string,
  id: string,
  input: UpdateUserInput,
): Promise<DirectoryUser> {
  const config = getReqResConfig();
  const payload = {
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
  };

  try {
    const result = await reqResRequest(`/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: payload,
    });
    if (result.ok) {
      return simulatedUser(id, input);
    }
    if (isWriteLimitation(result) && config.fallback) {
      warnFallback(
        "update user",
        `upstream returned ${result.status} (${upstreamErrorMessage(result.body) || "rejected"})`,
      );
      return simulatedUser(id, input);
    }
    if (result.status === 404) {
      if (config.fallback) {
        // Locally created users do not exist in ReqRes's seed collection.
        warnFallback("update user", `upstream returned 404 for user ${id}`);
        return simulatedUser(id, input);
      }
      throw new ReqResError({
        code: "not_found",
        status: 404,
        message: "That user no longer exists in the directory.",
        upstreamStatus: 404,
        upstreamError: upstreamErrorMessage(result.body),
      });
    }
    if (isWriteLimitation(result)) throw writeRejected("update user", result);
    throw unexpected("update user", result);
  } catch (error) {
    if (error instanceof ReqResError) throw error;
    if (error instanceof ReqResTransportError && config.fallback) {
      warnFallback("update user", error.message);
      return simulatedUser(id, input);
    }
    throw transportFailure("update user", error);
  }
}

/** DELETE /users/:id. Requires the ReqRes API key; falls back to a simulated delete. */
export async function deleteUser(token: string, id: string): Promise<void> {
  const config = getReqResConfig();
  try {
    const result = await reqResRequest(`/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token,
    });
    if (result.ok) return;
    if (isWriteLimitation(result) && config.fallback) {
      warnFallback(
        "delete user",
        `upstream returned ${result.status} (${upstreamErrorMessage(result.body) || "rejected"})`,
      );
      return;
    }
    if (result.status === 404) {
      if (config.fallback) {
        warnFallback("delete user", `upstream returned 404 for user ${id}`);
        return;
      }
      throw new ReqResError({
        code: "not_found",
        status: 404,
        message: "That user no longer exists in the directory.",
        upstreamStatus: 404,
        upstreamError: upstreamErrorMessage(result.body),
      });
    }
    if (isWriteLimitation(result)) throw writeRejected("delete user", result);
    throw unexpected("delete user", result);
  } catch (error) {
    if (error instanceof ReqResError) throw error;
    if (error instanceof ReqResTransportError && config.fallback) {
      warnFallback("delete user", error.message);
      return;
    }
    throw transportFailure("delete user", error);
  }
}
