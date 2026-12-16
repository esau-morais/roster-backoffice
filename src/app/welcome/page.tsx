import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Welcome",
};

/** The brief calls the post-auth landing "welcome"; Roster serves it at /dashboard. */
export default async function WelcomePage() {
  const session = await getSession();
  redirect(session ? "/dashboard" : "/sign-up");
}
