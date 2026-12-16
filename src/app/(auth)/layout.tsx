import { Newsreader } from "next/font/google";
import type { ReactNode } from "react";
import Link from "next/link";
import { BrandPanel } from "@/components/auth/brand-panel";
import { Logo } from "@/components/ui/logo";
import { ThemeMenu } from "@/components/ui/theme-menu";
import { redirectIfAuthenticated } from "@/lib/auth/guards";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  style: ["normal", "italic"],
  display: "swap",
});

export default async function AuthLayout({ children }: { children: ReactNode }) {
  await redirectIfAuthenticated();

  return (
    <div
      className={`${newsreader.variable} grid min-h-dvh lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]`}
    >
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-6 sm:px-10">
          <Link
            href="/"
            aria-label="Roster home"
            className="focus-visible:ring-ring focus-visible:ring-offset-background rounded-lg focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <ThemeMenu />
        </header>

        <main
          id="main-content"
          className="flex flex-1 items-center justify-center px-6 py-5 sm:px-10 sm:py-6"
        >
          <div className="w-full max-w-[400px]">{children}</div>
        </main>

        <footer className="text-ink-muted flex items-center justify-between gap-4 px-6 py-5 text-[12px] leading-4 sm:px-10">
          <span>© 2026 Roster</span>
          <span className="hidden sm:inline">Demo back-office on ReqRes</span>
        </footer>
      </div>

      <BrandPanel />
    </div>
  );
}
