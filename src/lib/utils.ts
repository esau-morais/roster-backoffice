import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Turns "Ada Lovelace" into "AL"; falls back to the email when names are empty. */
export function initials(firstName: string, lastName: string, email = ""): string {
  const first = firstName.trim();
  const last = lastName.trim();
  const letters = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  if (letters) return letters;
  return email.trim().slice(0, 2).toUpperCase() || "?";
}

/** "ada.lovelace@example.com" -> { firstName: "Ada", lastName: "Lovelace" } */
export function namesFromEmail(email: string): { firstName: string; lastName: string } {
  const local = email.split("@")[0] ?? "";
  const parts = local
    .split(/[._+-]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const capitalize = (value: string) =>
    value.length === 0
      ? value
      : value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  if (parts.length === 0) return { firstName: "There", lastName: "" };
  if (parts.length === 1) return { firstName: capitalize(parts[0]!), lastName: "" };
  return {
    firstName: capitalize(parts[0]!),
    lastName: parts.slice(1).map(capitalize).join(" "),
  };
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

/** Deterministic avatar tint index from a user id, 0..5. */
export function avatarTintFor(seed: string | number): number {
  const value = String(seed);
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash % 6;
}
