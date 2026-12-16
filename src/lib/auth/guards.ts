import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SessionIdentity } from "@/lib/reqres/types";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export const getSession = cache(async (): Promise<SessionIdentity | null> => {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
});

export async function requireSession(): Promise<SessionIdentity> {
  const session = await getSession();
  if (!session) redirect("/sign-up");
  return session;
}

export async function redirectIfAuthenticated(): Promise<void> {
  const session = await getSession();
  if (session) redirect("/dashboard");
}
