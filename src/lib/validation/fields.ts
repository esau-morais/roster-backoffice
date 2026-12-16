import { z } from "zod";

export const NAME_MAX_LENGTH = 60;
export const EMAIL_MAX_LENGTH = 254;

export const emailField = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .max(EMAIL_MAX_LENGTH, "Email is too long.")
  .pipe(z.email({ error: "Enter a valid email address." }));

export function nameField(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(NAME_MAX_LENGTH, `${label} must be ${NAME_MAX_LENGTH} characters or fewer.`);
}
