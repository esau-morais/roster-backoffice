import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Logo } from "@/components/ui/logo";
import { ThemeMenu } from "@/components/ui/theme-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import { requireSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Dashboard",
};

const NEXT_UP = [
  "Six users per page",
  "Create, edit & remove",
  "Light, dark & system themes",
];

/** Protected landing page. The full directory replaces this overview next. */
export default async function DashboardPage() {
  const session = await requireSession();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border bg-background/85 sticky top-0 z-30 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            aria-label="Roster dashboard"
            className="focus-visible:ring-ring focus-visible:ring-offset-background rounded-lg focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none"
          >
            <Logo />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="border-border bg-surface mr-1 hidden items-center gap-2.5 rounded-full border py-1 pr-3 pl-1 sm:flex">
              <UserAvatar
                id={session.email}
                firstName={session.firstName}
                lastName={session.lastName}
                email={session.email}
                size="sm"
              />
              <span className="text-foreground text-[13px] leading-4 font-medium">
                {session.firstName} {session.lastName}
              </span>
            </div>
            <ThemeMenu />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="animate-fade-up max-w-2xl">
          <p className="eyebrow">Workspace overview</p>
          <h1 className="text-foreground mt-3 text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[52px]">
            Hello {session.firstName}
          </h1>
          <p className="text-ink-soft mt-4 text-base leading-7">
            You&apos;re signed in as{" "}
            <span className="text-foreground font-medium">{session.email}</span>. Your
            session lives in a signed, httpOnly cookie. The ReqRes token stays out of
            client JavaScript and API responses.
          </p>
        </div>

        <section className="mt-10 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="border-border bg-surface rounded-2xl border p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-foreground text-[17px] font-semibold tracking-[-0.015em]">
                User directory
              </h2>
              <span className="border-border bg-background text-ink-muted rounded-full border px-2.5 py-1 font-mono text-[10px] leading-4 font-medium tracking-[0.08em] uppercase">
                Next up
              </span>
            </div>
            <p className="text-ink-soft mt-2 max-w-lg text-sm leading-6">
              The foundation is in place: session handling, route protection, theme
              persistence, and the ReqRes service layer. The full directory, six per
              page with create, edit, and remove, plugs in here next.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {NEXT_UP.map((item) => (
                <li
                  key={item}
                  className="text-ink-soft flex items-start gap-2 text-[13px] leading-5"
                >
                  <CircleCheck
                    aria-hidden="true"
                    className="text-success mt-0.5 size-4 shrink-0"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-border bg-background rounded-2xl border p-6 sm:p-8">
            <h2 className="text-foreground text-[17px] font-semibold tracking-[-0.015em]">
              Active session
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Name</dt>
                <dd className="text-foreground font-medium">
                  {session.firstName} {session.lastName}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Email</dt>
                <dd className="text-foreground max-w-[220px] truncate font-medium">
                  {session.email}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Status</dt>
                <dd className="text-success inline-flex items-center gap-1.5 font-medium">
                  <span
                    aria-hidden="true"
                    className="bg-success size-1.5 rounded-full"
                  />
                  Signed in
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
    </div>
  );
}
