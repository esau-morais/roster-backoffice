import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center"
    >
      <Logo />
      <p className="eyebrow mt-10">404 · Off the roster</p>
      <h1 className="text-foreground mt-3 text-[32px] font-semibold tracking-[-0.03em] text-balance sm:text-[38px]">
        We couldn&apos;t find that page.
      </h1>
      <p className="text-ink-soft mt-3 max-w-md text-[15px] leading-6">
        The link may be old, or the page may have moved. Head back to your directory to
        keep going.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/dashboard">
            Back to dashboard
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    </main>
  );
}
