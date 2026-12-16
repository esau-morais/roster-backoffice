import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/guards";

/** Signed-out visitors land on sign-up; active sessions go to the dashboard. */
export default async function HomePage() {
  const session = await getSession();
  redirect(session ? "/dashboard" : "/sign-up");
}
