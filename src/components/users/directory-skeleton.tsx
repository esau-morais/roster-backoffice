import { PAGE_SIZE } from "@/lib/users/directory";

const ROWS = Array.from({ length: PAGE_SIZE }, (_, index) => index);

export function DirectoryTableSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="bg-surface border-border h-9 border-b" />
      {ROWS.map((row) => (
        <div
          key={row}
          className="border-border flex items-center gap-3 border-b px-4 py-3 last:border-b-0 sm:px-5"
        >
          <span className="bg-surface-strong size-9 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-1.5">
            <span className="bg-surface-strong h-3.5 w-36 max-w-full rounded" />
            <span className="bg-surface-strong h-3 w-52 max-w-full rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DirectorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading users"
      className="border-border bg-background overflow-hidden rounded-2xl border"
    >
      <div className="border-border flex items-center justify-between gap-4 border-b p-4 sm:p-5">
        <div className="grid animate-pulse gap-1.5">
          <span className="bg-surface-strong h-4 w-32 rounded" />
          <span className="bg-surface-strong h-3 w-20 rounded" />
        </div>
        <span className="bg-surface-strong h-10 w-28 animate-pulse rounded-lg" />
      </div>
      <DirectoryTableSkeleton />
    </div>
  );
}
