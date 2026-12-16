import { describe, expect, it } from "vitest";
import {
  emailTaken,
  PAGE_SIZE,
  pageWindow,
  paginate,
  parsePageParam,
  searchUsers,
  withCreatedUser,
  withoutUser,
  withUpdatedUser,
  type DirectoryEntry,
} from "@/lib/users/directory";

function user(id: number, overrides: Partial<DirectoryEntry> = {}): DirectoryEntry {
  return {
    id: String(id),
    email: `user${id}@example.com`,
    firstName: `First${id}`,
    lastName: `Last${id}`,
    avatar: `https://reqres.in/img/faces/${id}-image.jpg`,
    ...overrides,
  };
}

const twelve = Array.from({ length: 12 }, (_, index) => user(index + 1));

describe("paginate", () => {
  it("shows six users per page and reports the range shown", () => {
    const result = paginate(twelve, 2);
    expect(PAGE_SIZE).toBe(6);
    expect(result.items.map((item) => item.id)).toEqual([
      "7",
      "8",
      "9",
      "10",
      "11",
      "12",
    ]);
    expect(result).toMatchObject({
      page: 2,
      totalPages: 2,
      from: 7,
      to: 12,
      total: 12,
    });
  });

  it("clamps to the last page when a delete empties the current one", () => {
    const result = paginate(twelve.slice(0, 6), 2);
    expect(result.page).toBe(1);
    expect(result.items).toHaveLength(6);
  });

  it("returns one empty page with a zero range when nothing matches", () => {
    expect(paginate([], 3)).toMatchObject({
      page: 1,
      totalPages: 1,
      from: 0,
      to: 0,
      items: [],
    });
  });
});

describe("parsePageParam", () => {
  it.each([
    [null, 1],
    ["", 1],
    ["0", 1],
    ["-4", 1],
    ["abc", 1],
    ["2.7", 2],
    ["3", 3],
  ])("reads %j from the URL as page %i", (value, expected) => {
    expect(parsePageParam(value)).toBe(expected);
  });
});

describe("searchUsers", () => {
  const people = [
    user(1, {
      firstName: "Janet",
      lastName: "Weaver",
      email: "janet.weaver@reqres.in",
    }),
    user(2, { firstName: "José", lastName: "Álvarez", email: "jose@example.com" }),
    user(3, { firstName: "Emma", lastName: "Wong", email: "emma.wong@reqres.in" }),
  ];

  it("matches full names across first and last name", () => {
    expect(searchUsers(people, "janet wea").map((item) => item.id)).toEqual(["1"]);
  });

  it("matches email and ignores case, accents and outer spaces", () => {
    expect(searchUsers(people, "  ALVAREZ ").map((item) => item.id)).toEqual(["2"]);
    expect(searchUsers(people, "WONG@REQRES").map((item) => item.id)).toEqual(["3"]);
  });

  it("returns every user for a blank query", () => {
    expect(searchUsers(people, "   ")).toBe(people);
  });
});

describe("local mutations", () => {
  it("puts a created user first and marks it as created", () => {
    const created = user(99, { avatar: null });
    const next = withCreatedUser(twelve, created);
    expect(next[0]).toEqual({ ...created, change: "created" });
    expect(next).toHaveLength(13);
  });

  it("keeps the avatar and position when a seed user is updated", () => {
    const next = withUpdatedUser(twelve, {
      id: "3",
      firstName: "Emma",
      lastName: "Stone",
      email: "emma.stone@example.com",
      avatar: null,
    });
    expect(next[2]).toEqual({
      ...twelve[2],
      firstName: "Emma",
      lastName: "Stone",
      email: "emma.stone@example.com",
      change: "updated",
    });
  });

  it("keeps the created marker when a locally created user is edited", () => {
    const list = withCreatedUser(twelve, user(99));
    const next = withUpdatedUser(list, { ...user(99), firstName: "Renamed" });
    expect(next[0]).toMatchObject({ firstName: "Renamed", change: "created" });
  });

  it("removes only the deleted user", () => {
    const next = withoutUser(twelve, "5");
    expect(next).toHaveLength(11);
    expect(next.some((item) => item.id === "5")).toBe(false);
  });
});

describe("emailTaken", () => {
  it("flags another user's email in any case but lets a user keep their own", () => {
    expect(emailTaken(twelve, " USER4@example.com ")).toBe(true);
    expect(emailTaken(twelve, "user4@example.com", "4")).toBe(false);
    expect(emailTaken(twelve, "new@example.com")).toBe(false);
  });
});

describe("pageWindow", () => {
  it("lists every page when there are seven or fewer", () => {
    expect(pageWindow(2, 3)).toEqual([1, 2, 3]);
  });

  it("collapses distant pages into gaps around the current page", () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, "gap", 20]);
    expect(pageWindow(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(pageWindow(20, 20)).toEqual([1, "gap", 18, 19, 20]);
  });
});
