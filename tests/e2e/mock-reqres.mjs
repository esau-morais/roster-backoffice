#!/usr/bin/env node
/**
 * Tiny ReqRes-compatible mock used by the Playwright suite.
 *
 * It behaves like the real reqres.in demo API in the ways that matter here:
 * - the user collection is read-only (mutations succeed but never persist),
 * - mutations require an `x-api-key` header,
 * - only seed users can sign in or register.
 *
 * Every request is logged (with passwords redacted) so tests can assert that
 * the app forwarded the session token as `Authorization: Bearer <token>`.
 */
import http from "node:http";

const PORT = Number(process.env.MOCK_REQRES_PORT ?? 4010);
const API_KEY = process.env.MOCK_REQRES_API_KEY ?? "e2e-api-key";

const SEED_USERS = [
  [1, "george.bluth@reqres.in", "George", "Bluth"],
  [2, "janet.weaver@reqres.in", "Janet", "Weaver"],
  [3, "emma.wong@reqres.in", "Emma", "Wong"],
  [4, "eve.holt@reqres.in", "Eve", "Holt"],
  [5, "charles.morris@reqres.in", "Charles", "Morris"],
  [6, "tracey.ramos@reqres.in", "Tracey", "Ramos"],
  [7, "michael.lawson@reqres.in", "Michael", "Lawson"],
  [8, "lindsay.ferguson@reqres.in", "Lindsay", "Ferguson"],
  [9, "tobias.funke@reqres.in", "Tobias", "Funke"],
  [10, "byron.fields@reqres.in", "Byron", "Fields"],
  [11, "george.edwards@reqres.in", "George", "Edwards"],
  [12, "rachel.howell@reqres.in", "Rachel", "Howell"],
].map(([id, email, first_name, last_name]) => ({
  id,
  email,
  first_name,
  last_name,
  avatar: `https://reqres.in/img/faces/${id}-image.jpg`,
}));

let requestLog = [];
let createdCounter = 100;

function send(res, status, body) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error("payload too large"));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("invalid json"));
      }
    });
    req.on("error", reject);
  });
}

function redact(body) {
  if (!body || typeof body !== "object") return body;
  const clone = { ...body };
  if ("password" in clone) clone.password = "[redacted]";
  return clone;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const method = req.method ?? "GET";
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/__health") return send(res, 200, { ok: true });

  if (pathname === "/__requests") return send(res, 200, { requests: requestLog });

  if (pathname === "/__reset" && method === "POST") {
    requestLog = [];
    createdCounter = 100;
    return send(res, 200, { ok: true });
  }

  let body = {};
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    try {
      body = await readBody(req);
    } catch {
      return send(res, 400, { error: "invalid payload" });
    }
  }

  requestLog.push({
    method,
    path: pathname,
    query: Object.fromEntries(url.searchParams.entries()),
    authorization: req.headers.authorization ?? null,
    hasApiKey: req.headers["x-api-key"] === API_KEY,
    body: redact(body),
  });

  const seedMatch = SEED_USERS.find(
    (user) => user.email.toLowerCase() === String(body.email ?? "").toLowerCase(),
  );

  // ---- Auth ----
  if (pathname === "/api/login" && method === "POST") {
    if (!body.email || !body.password) {
      return send(res, 400, { error: "Missing email or username" });
    }
    if (!seedMatch) return send(res, 400, { error: "user not found" });
    return send(res, 200, { token: `e2e-token-${seedMatch.id}` });
  }

  if (pathname === "/api/register" && method === "POST") {
    if (!body.email || !body.password) {
      return send(res, 400, { error: "Missing email or username" });
    }
    if (!seedMatch) {
      return send(res, 400, { error: "Note: Only defined users succeed registration" });
    }
    return send(res, 200, { id: seedMatch.id, token: `e2e-token-${seedMatch.id}` });
  }

  // ---- Users collection ----
  if (pathname === "/api/users" && method === "GET") {
    const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
    const perPageRaw = Number(url.searchParams.get("per_page") ?? "6") || 6;
    const perPage = Math.min(100, Math.max(1, perPageRaw));
    const total = SEED_USERS.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const start = (page - 1) * perPage;
    return send(res, 200, {
      page,
      per_page: perPage,
      total,
      total_pages: totalPages,
      data: SEED_USERS.slice(start, start + perPage),
    });
  }

  if (pathname === "/api/users" && method === "POST") {
    if (req.headers["x-api-key"] !== API_KEY) {
      return send(res, 401, {
        error: "missing_api_key",
        message: "The x-api-key header is required for this endpoint.",
      });
    }
    if (!body.email || !body.first_name || !body.last_name) {
      return send(res, 400, { error: "Missing required fields" });
    }
    createdCounter += 1;
    return send(res, 201, {
      id: String(createdCounter),
      first_name: body.first_name,
      last_name: body.last_name,
      email: body.email,
      createdAt: new Date().toISOString(),
    });
  }

  const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
  if (userMatch) {
    const id = Number(userMatch[1]);
    if (method === "PUT" || method === "PATCH") {
      if (req.headers["x-api-key"] !== API_KEY) {
        return send(res, 401, {
          error: "missing_api_key",
          message: "The x-api-key header is required for this endpoint.",
        });
      }
      return send(res, 200, {
        first_name: body.first_name,
        last_name: body.last_name,
        email: body.email,
        updatedAt: new Date().toISOString(),
      });
    }
    if (method === "DELETE") {
      if (req.headers["x-api-key"] !== API_KEY) {
        return send(res, 401, {
          error: "missing_api_key",
          message: "The x-api-key header is required for this endpoint.",
        });
      }
      if (!SEED_USERS.some((user) => user.id === id)) {
        return send(res, 404, { error: "user not found" });
      }
      return send(res, 204, undefined);
    }
  }

  return send(res, 404, { error: "not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[mock-reqres] listening on http://127.0.0.1:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
