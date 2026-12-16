import { userInputSchema, type UserInput } from "@/lib/validation/user";
import { fieldErrorsFromZod, jsonError, readJsonBody } from "./http";

type UserPayloadResult =
  | { ok: true; input: UserInput }
  | { ok: false; response: ReturnType<typeof jsonError> };

export async function readUserPayload(request: Request): Promise<UserPayloadResult> {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) {
    return {
      ok: false,
      response: jsonError(parsed.status, parsed.code, parsed.message),
    };
  }
  const validation = userInputSchema.safeParse(parsed.data);
  if (!validation.success) {
    return {
      ok: false,
      response: jsonError(
        422,
        "validation_error",
        "Please check the highlighted fields.",
        fieldErrorsFromZod(validation.error),
      ),
    };
  }
  return { ok: true, input: validation.data };
}
