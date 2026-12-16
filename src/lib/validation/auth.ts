import { z } from "zod";
import { emailField, nameField } from "./fields";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const passwordField = z.string().superRefine((value, ctx) => {
  if (value.length === 0) {
    ctx.addIssue({ code: "custom", message: "Password is required." });
    return;
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    });
    return;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    });
  }
});

/**
 * Sign-up payload. `confirmPassword` is validated here as well as in the form
 * so a mismatched pair can never reach the ReqRes /register call.
 */
export const registerSchema = z
  .object({
    firstName: nameField("First name"),
    lastName: nameField("Last name"),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(
      PASSWORD_MAX_LENGTH,
      `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    ),
});

export type RegisterFormValues = z.input<typeof registerSchema>;
export type RegisterPayload = z.output<typeof registerSchema>;
export type LoginFormValues = z.input<typeof loginSchema>;
export type LoginPayload = z.output<typeof loginSchema>;

export type PasswordScore = 0 | 1 | 2 | 3;

export interface PasswordStrength {
  score: PasswordScore;
  label: "Too short" | "Fair" | "Good" | "Strong";
}

/**
 * Lightweight strength hint for the sign-up meter (not a security guarantee).
 * Minimum valid passwords score at least "Fair"; length and variety lift it.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { score: 0, label: "Too short" };
  }
  let points = 0;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  if (points >= 3) return { score: 3, label: "Strong" };
  if (points === 2) return { score: 2, label: "Good" };
  return { score: 1, label: "Fair" };
}
