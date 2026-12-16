import { z } from "zod";
import { emailField, nameField } from "./fields";

export const userInputSchema = z.object({
  firstName: nameField("First name"),
  lastName: nameField("Last name"),
  email: emailField,
});

export const userIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, "User id is not valid.");

export type UserFormValues = z.input<typeof userInputSchema>;
export type UserInput = z.output<typeof userInputSchema>;
