import Link from "next/link";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Logo } from "@/components/ui/logo";
import { ThemeMenu } from "@/components/ui/theme-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PublicUser } from "@/lib/auth/types";

export function DashboardHeader({ user }: { user: PublicUser }) {
  return (
    <header className="border-border bg-background/85 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          aria-label="Roster dashboard"
          className="focus-visible:ring-ring focus-visible:ring-offset-background rounded-lg focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none"
        >
          <Logo />
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <div className="border-border bg-surface mr-1 hidden min-w-0 items-center gap-2.5 rounded-full border py-1 pr-3 pl-1 sm:flex">
            <UserAvatar
              id={user.email}
              firstName={user.firstName}
              lastName={user.lastName}
              email={user.email}
              size="sm"
            />
            <span className="text-foreground max-w-48 truncate text-[13px] leading-4 font-medium">
              {user.firstName} {user.lastName}
            </span>
          </div>
          <ThemeMenu />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
