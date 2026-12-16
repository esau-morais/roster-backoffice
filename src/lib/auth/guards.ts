import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SessionIdentity } from "@/lib/reqres/types";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

/** Reads and verifies the session cookie once per server render. */
export const getSession = cache(async (): Promise<SessionIdentity | null> => {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
});

/** Use in protected server components: sends signed-out visitors to sign-up. */
export async function requireSession(): Promise<SessionIdentity> {
  const session = await getSession();
  if (!session) redirect("/sign-up");
  return session;
}

/** Use on auth-only-for-guests pages: active sessions go straight to the dashboard. */
export async function redirectIfAuthenticated(): Promise<void> {
  const session = await getSession();
  if (session) redirect("/dashboard");
}
