"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const handleSignOut = async () => {
    setPending(true);
    try {
      await postJson<{ ok: boolean }>("/api/auth/logout", {});
      toast.success("Signed out", { description: "See you next time." });
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setPending(false);
      toast.error("Couldn't sign out", {
        description: "Check your connection and try again.",
      });
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleSignOut}
      loading={pending}
      className="gap-1.5"
    >
      {pending ? null : <LogOut aria-hidden="true" className="size-3.5" />}
      <span>{pending ? "Signing out…" : "Sign out"}</span>
    </Button>
  );
}
