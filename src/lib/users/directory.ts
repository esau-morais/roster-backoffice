import type { DirectoryUser } from "@/lib/reqres/types";

export const PAGE_SIZE = 6;

export type LocalChange = "created" | "updated";

export interface DirectoryEntry extends DirectoryUser {
  change?: LocalChange;
}

export function displayName(user: DirectoryUser): string {
  return `${user.firstName} ${user.lastName}`.trim() || user.email;
}

export interface PageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
}

export function parsePageParam(value: string | null): number {
  const page = Math.floor(Number(value));
  return Number.isFinite(page) && page >= 1 ? page : 1;
}

export function paginate<T>(items: T[], requestedPage: number): PageSlice<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = items.slice(start, start + PAGE_SIZE);
  return {
    items: pageItems,
    page,
    totalPages,
    total,
    from: pageItems.length > 0 ? start + 1 : 0,
    to: start + pageItems.length,
  };
}

const DIACRITICS = /[̀-ͯ]/g;
const WHITESPACE = /\s+/g;

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .replace(WHITESPACE, " ")
    .trim();
}

export function searchUsers<T extends DirectoryUser>(users: T[], query: string): T[] {
  const needle = normalize(query);
  if (!needle) return users;
  return users.filter((user) =>
    normalize(`${user.firstName} ${user.lastName} ${user.email}`).includes(needle),
  );
}

export function withCreatedUser(
  users: DirectoryEntry[],
  user: DirectoryUser,
): DirectoryEntry[] {
  return [{ ...user, change: "created" }, ...users];
}

export function withUpdatedUser(
  users: DirectoryEntry[],
  user: DirectoryUser,
): DirectoryEntry[] {
  return users.map((existing) =>
    existing.id === user.id
      ? {
          ...existing,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          change: existing.change ?? "updated",
        }
      : existing,
  );
}

export function withoutUser(users: DirectoryEntry[], id: string): DirectoryEntry[] {
  return users.filter((user) => user.id !== id);
}

export function emailTaken(
  users: DirectoryUser[],
  email: string,
  exceptId?: string,
): boolean {
  const needle = email.trim().toLowerCase();
  return users.some(
    (user) => user.id !== exceptId && user.email.toLowerCase() === needle,
  );
}

export type PageWindowItem = number | "gap";

export function pageWindow(current: number, totalPages: number): PageWindowItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set([1, totalPages, current - 1, current, current + 1]);
  if (current <= 2) pages.add(3);
  if (current >= totalPages - 1) pages.add(totalPages - 2);
  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
  const result: PageWindowItem[] = [];
  for (const page of sorted) {
    const previous = result.at(-1);
    if (typeof previous === "number" && page - previous > 1) result.push("gap");
    result.push(page);
  }
  return result;
}
