import { describe, expect, it } from "vitest";
import { avatarTintFor, cn, initials, namesFromEmail, pluralize } from "@/lib/utils";

describe("cn", () => {
  it("merges conditional classes and resolves Tailwind conflicts", () => {
    expect(cn("px-2 text-sm", false && "hidden", "px-4")).toBe("text-sm px-4");
    expect(cn("bg-background", { "text-foreground": true, italic: false })).toBe(
      "bg-background text-foreground",
    );
  });
});

describe("initials", () => {
  it("uses the first letters of first and last name", () => {
    expect(initials("Ada", "Lovelace")).toBe("AL");
    expect(initials("  grace ", " hopper ")).toBe("GH");
  });

  it("falls back to the email when names are missing", () => {
    expect(initials("", "", "eve.holt@reqres.in")).toBe("EV");
    expect(initials("", "")).toBe("?");
    expect(initials("  ", "  ", "")).toBe("?");
  });

  it("works with a single name", () => {
    expect(initials("Prince", "")).toBe("P");
  });
});

describe("namesFromEmail", () => {
  it("splits dotted ReqRes emails into a first and last name", () => {
    expect(namesFromEmail("eve.holt@reqres.in")).toEqual({
      firstName: "Eve",
      lastName: "Holt",
    });
    expect(namesFromEmail("GEORGE.BLUTH@reqres.in")).toEqual({
      firstName: "George",
      lastName: "Bluth",
    });
  });

  it("handles a single name and multi-part locals", () => {
    expect(namesFromEmail("ada@example.com")).toEqual({
      firstName: "Ada",
      lastName: "",
    });
    expect(namesFromEmail("mary_jane+ops@example.com")).toEqual({
      firstName: "Mary",
      lastName: "Jane Ops",
    });
  });

  it("returns a neutral fallback when the email has no usable local part", () => {
    expect(namesFromEmail("@example.com")).toEqual({
      firstName: "There",
      lastName: "",
    });
    expect(namesFromEmail("...@example.com")).toEqual({
      firstName: "There",
      lastName: "",
    });
  });
});

describe("pluralize", () => {
  it("uses singular only for exactly one", () => {
    expect(pluralize(1, "user")).toBe("user");
    expect(pluralize(0, "user")).toBe("users");
    expect(pluralize(2, "user")).toBe("users");
  });

  it("accepts an explicit plural", () => {
    expect(pluralize(1, "person", "people")).toBe("person");
    expect(pluralize(3, "person", "people")).toBe("people");
  });
});

describe("avatarTintFor", () => {
  it("returns a stable tint index between 0 and 5", () => {
    const first = avatarTintFor(7);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(6);
    expect(avatarTintFor("7")).toBe(first);
    expect(avatarTintFor("eve.holt@reqres.in")).toBe(
      avatarTintFor("eve.holt@reqres.in"),
    );
  });

  it("spreads different seeds across tints", () => {
    const tints = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(avatarTintFor));
    expect(tints.size).toBeGreaterThan(1);
  });
});
