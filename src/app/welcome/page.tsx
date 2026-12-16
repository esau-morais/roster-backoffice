import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Welcome",
};

export default async function WelcomePage() {
  const session = await getSession();
  redirect(session ? "/dashboard" : "/sign-up");
}
