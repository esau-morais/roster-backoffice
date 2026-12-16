// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  fieldErrorsFromZod,
  handleRouteError,
  jsonError,
  jsonOk,
  MAX_JSON_BODY_CHARS,
  readJsonBody,
} from "@/lib/api/http";
import { ReqResError } from "@/lib/reqres/errors";

afterEach(() => {
  vi.restoreAllMocks();
});

function postRequest(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("JSON response helpers", () => {
  it("wraps success payloads with status and headers", async () => {
    const response = jsonOk(
      { hello: "world" },
      { status: 201, headers: { "x-test": "1" } },
    );
    expect(response.status).toBe(201);
    expect(response.headers.get("x-test")).toBe("1");
    await expect(response.json()).resolves.toEqual({ hello: "world" });

    const defaultResponse = jsonOk({ ok: true });
    expect(defaultResponse.status).toBe(200);
  });

  it("shapes error payloads and omits empty field errors", async () => {
    const plain = jsonError(401, "unauthenticated", "No active session.");
    expect(plain.status).toBe(401);
    await expect(plain.json()).resolves.toEqual({
      error: { code: "unauthenticated", message: "No active session." },
    });

    const withFields = jsonError(422, "validation_error", "Fix the form.", {
      email: ["Enter a valid email address."],
    });
    await expect(withFields.json()).resolves.toEqual({
      error: {
        code: "validation_error",
        message: "Fix the form.",
        fieldErrors: { email: ["Enter a valid email address."] },
      },
    });

    const emptyFields = jsonError(400, "bad_request", "Nope.", {});
    await expect(emptyFields.json()).resolves.toEqual({
      error: { code: "bad_request", message: "Nope." },
    });
  });
});

describe("fieldErrorsFromZod", () => {
  it("groups issues by their dotted path and keeps schema-level errors under _form", () => {
    const schema = z
      .object({
        email: z.email("Enter a valid email address."),
        profile: z.object({ age: z.number("Age must be a number.") }),
      })
      .refine(() => false, { error: "Form level problem." });

    const result = schema.safeParse({ email: "nope", profile: { age: "old" } });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromZod(result.error)).toEqual({
        email: ["Enter a valid email address."],
        "profile.age": ["Age must be a number."],
      });
    }

    const valuesValid = schema.safeParse({
      email: "eve@example.com",
      profile: { age: 30 },
    });
    expect(valuesValid.success).toBe(false);
    if (!valuesValid.success) {
      expect(fieldErrorsFromZod(valuesValid.error)).toEqual({
        _form: ["Form level problem."],
      });
    }
  });

  it("appends multiple messages for the same field", () => {
    const schema = z.object({
      password: z.string().min(8, "Too short.").regex(/\d/, "Needs a number."),
    });
    const result = schema.safeParse({ password: "short" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromZod(result.error)).toEqual({
        password: ["Too short.", "Needs a number."],
      });
    }
  });
});

describe("readJsonBody", () => {
  it("parses JSON payloads", async () => {
    await expect(
      readJsonBody(postRequest('{"email":"eve@example.com"}')),
    ).resolves.toEqual({
      ok: true,
      data: { email: "eve@example.com" },
    });
  });

  it("rejects empty, malformed and unreadable bodies with 400", async () => {
    await expect(readJsonBody(postRequest(""))).resolves.toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
      message: "We couldn't read that request. Reload the page and try again.",
    });
    await expect(readJsonBody(postRequest("{not json"))).resolves.toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });
    await expect(readJsonBody(postRequest("   "))).resolves.toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });

    const broken = {
      headers: new Headers(),
      text: () => Promise.reject(new Error("stream closed")),
    } as unknown as Request;
    await expect(readJsonBody(broken)).resolves.toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });
  });

  it("rejects oversized bodies with 413 by length or declared content-length", async () => {
    const huge = `{"value":"${"a".repeat(MAX_JSON_BODY_CHARS)}"}`;
    await expect(readJsonBody(postRequest(huge))).resolves.toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });

    const declared = postRequest('{"ok":true}', {
      "content-length": String(MAX_JSON_BODY_CHARS + 1),
    });
    await expect(readJsonBody(declared)).resolves.toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });
  });
});

describe("handleRouteError", () => {
  it("maps ReqResError values to their HTTP status without leaking internals", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = handleRouteError(
      new ReqResError({
        code: "upstream_rejected",
        status: 502,
        message: "The user service rejected this change.",
        upstreamStatus: 401,
        upstreamError: "missing_api_key",
      }),
      "test-scope",
    );
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "upstream_rejected",
        message: "The user service rejected this change.",
      },
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("missing_api_key"));
  });

  it("does not log when a ReqResError has no upstream status", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    handleRouteError(
      new ReqResError({
        code: "upstream_unavailable",
        status: 503,
        message: "Offline.",
      }),
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("turns unknown errors into a generic 500 without exposing details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleRouteError(
      new Error("database password leaked"),
      "test-scope",
    );
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "internal_error",
        message: "Something went wrong on our side. Please try again.",
      },
    });
    expect(log).toHaveBeenCalledWith(
      "[test-scope] unexpected error",
      expect.any(Error),
    );
  });
});
