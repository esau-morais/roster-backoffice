"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center"
    >
      <Logo />
      <p className="eyebrow mt-10">Something went wrong</p>
      <h1 className="text-foreground mt-3 text-[32px] font-semibold tracking-[-0.03em] text-balance sm:text-[38px]">
        This page hit a snag.
      </h1>
      <p className="text-ink-soft mt-3 max-w-md text-[15px] leading-6">
        An unexpected error interrupted the render. Your session is untouched — try
        again, or head back to the dashboard.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset} size="lg">
          <RotateCcw aria-hidden="true" className="size-4" />
          Try again
        </Button>
        <Button asChild variant="secondary" size="lg">
          {/* Hard navigation is intentional: the error boundary may wrap a broken router state. */}
          <a href="/dashboard">Go to dashboard</a>
        </Button>
      </div>
    </main>
  );
}
