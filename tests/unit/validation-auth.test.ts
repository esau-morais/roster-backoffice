import { describe, expect, it } from "vitest";
import {
  loginSchema,
  passwordStrength,
  PASSWORD_MAX_LENGTH,
  registerSchema,
} from "@/lib/validation/auth";

const validRegistration = {
  firstName: "Eve",
  lastName: "Holt",
  email: "eve.holt@reqres.in",
  password: "cityslicka",
  confirmPassword: "cityslicka",
};

describe("registerSchema", () => {
  it("accepts a complete, matching payload and trims text fields", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      firstName: "  Eve ",
      lastName: " Holt  ",
      email: "  eve.holt@reqres.in  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(validRegistration);
    }
  });

  it("rejects a mismatched password confirmation on the confirm field", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: "cityslickaa",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find(
        (item) => item.path[0] === "confirmPassword",
      );
      expect(issue?.message).toBe("Passwords do not match.");
    }
  });

  it("requires every field", () => {
    const result = registerSchema.safeParse({
      firstName: "",
      lastName: " ",
      email: "",
      password: "",
      confirmPassword: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = Object.fromEntries(
        result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
      );
      expect(messages).toMatchObject({
        firstName: "First name is required.",
        lastName: "Last name is required.",
        email: "Email is required.",
        password: "Password is required.",
        confirmPassword: "Confirm your password.",
      });
    }
  });

  it("validates email shape and password/length limits", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      email: "not-an-email",
      password: "short1",
      confirmPassword: "short1",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain("Enter a valid email address.");
      expect(messages).toContain("Password must be at least 8 characters.");
    }

    const tooLong = registerSchema.safeParse({
      ...validRegistration,
      firstName: "A".repeat(61),
      lastName: "B".repeat(61),
      email: `${"a".repeat(250)}@example.com`,
      password: "x".repeat(PASSWORD_MAX_LENGTH + 1),
      confirmPassword: "x".repeat(PASSWORD_MAX_LENGTH + 1),
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      const messages = tooLong.error.issues.map((issue) => issue.message);
      expect(messages.some((message) => message.includes("First name"))).toBe(true);
      expect(messages.some((message) => message.includes("Last name"))).toBe(true);
      expect(messages).toContain("Email is too long.");
      expect(
        messages.some((message) => message.includes("128 characters or fewer")),
      ).toBe(true);
    }
  });

  it("reports an empty confirmation as its own error before comparing", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        "Confirm your password.",
      );
    }
  });
});

describe("loginSchema", () => {
  it("accepts a valid email and non-empty password", () => {
    const result = loginSchema.safeParse({
      email: " eve.holt@reqres.in ",
      password: "cityslicka",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("eve.holt@reqres.in");
    }
  });

  it("rejects malformed emails and empty or oversized passwords", () => {
    const empty = loginSchema.safeParse({ email: "nope", password: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      const messages = empty.error.issues.map((issue) => issue.message);
      expect(messages).toContain("Enter a valid email address.");
      expect(messages).toContain("Password is required.");
    }

    const long = loginSchema.safeParse({
      email: "eve@example.com",
      password: "x".repeat(PASSWORD_MAX_LENGTH + 1),
    });
    expect(long.success).toBe(false);
  });
});

describe("passwordStrength", () => {
  it.each([
    ["", 0, "Too short"],
    ["short", 0, "Too short"],
    ["cityslicka", 1, "Fair"],
    ["abcdefgh1", 1, "Fair"],
    ["Password1", 2, "Good"],
    ["abcdefghij12", 2, "Good"],
    ["Abcdefgh!", 2, "Good"],
    ["Str0ngPass!2026", 3, "Strong"],
    ["longpassword1!", 3, "Strong"],
  ])("scores %j as %i (%s)", (password, score, label) => {
    expect(passwordStrength(password)).toEqual({ score, label });
  });
});
