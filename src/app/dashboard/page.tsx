import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { QueryProvider } from "@/components/providers/query-provider";
import { DirectorySkeleton } from "@/components/users/directory-skeleton";
import { UserDirectory } from "@/components/users/user-directory";
import { requireSession } from "@/lib/auth/guards";
import { toPublicUser } from "@/lib/auth/session";
import { listAllUsers } from "@/lib/reqres/service";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function loadInitialUsers(token: string) {
  try {
    return await listAllUsers(token);
  } catch {
    return null;
  }
}

async function DirectorySection() {
  const session = await requireSession();
  const initialUsers = await loadInitialUsers(session.reqresToken);
  return (
    <QueryProvider>
      <UserDirectory initialUsers={initialUsers} currentUserEmail={session.email} />
    </QueryProvider>
  );
}

export default async function DashboardPage() {
  const session = await requireSession();

  return (
    <div className="bg-surface-strong flex min-h-dvh flex-col">
      <DashboardHeader user={toPublicUser(session)} />
      <main
        id="main-content"
        className="border-border bg-background mx-1.5 flex-1 rounded-t-[20px] border border-b-0 sm:mx-3"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="animate-fade-up mb-8 max-w-2xl">
            <p className="eyebrow">Admin console</p>
            <h1 className="text-foreground mt-3 text-[36px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance break-words sm:text-[44px]">
              Hello {session.firstName}
            </h1>
            <p className="text-ink-soft mt-3 text-base leading-7 text-pretty">
              Add, edit and remove the people in your workspace.
            </p>
          </div>
          <Suspense fallback={<DirectorySkeleton />}>
            <DirectorySection />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
