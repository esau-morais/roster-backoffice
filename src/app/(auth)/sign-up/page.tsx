import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Roster workspace and start managing your people directory.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
