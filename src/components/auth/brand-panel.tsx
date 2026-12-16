import { Check, ChevronLeft, ChevronRight, Search, ShieldCheck } from "lucide-react";

const FEATURES = [
  "Six people per page, never a wall of rows",
  "Create, edit, and remove in a couple of clicks",
  "Light or dark, remembered between visits",
];

const TINTS = [
  "bg-[#e8f1ff] text-[#0a4fc4] dark:bg-[#13233d] dark:text-[#a5c8ff]",
  "bg-[#eaf7ef] text-[#0b6b3a] dark:bg-[#0d2a1e] dark:text-[#6ee7a8]",
  "bg-[#fff2e0] text-[#9a4a06] dark:bg-[#2e1f0b] dark:text-[#f7c27a]",
  "bg-[#f3ecff] text-[#5b2ea6] dark:bg-[#231a3a] dark:text-[#c9b0ff]",
];

const ROLE_TONES: Record<string, string> = {
  Admin: "bg-accent-soft text-accent-soft-foreground",
  Member: "bg-surface-strong text-ink-soft",
  Guest: "bg-[#fff6e5] text-[#9a4a06] dark:bg-[#2e1f0b] dark:text-[#f7c27a]",
};

const PREVIEW_ROWS = [
  {
    initials: "GB",
    name: "George Bluth",
    email: "george.bluth@reqres.in",
    role: "Admin",
  },
  {
    initials: "JW",
    name: "Janet Weaver",
    email: "janet.weaver@reqres.in",
    role: "Member",
  },
  { initials: "EW", name: "Emma Wong", email: "emma.wong@reqres.in", role: "Member" },
  { initials: "EH", name: "Eve Holt", email: "eve.holt@reqres.in", role: "Guest" },
];

/** Illustrative directory card for the editorial side of the auth screens. */
function DirectoryPreview() {
  return (
    <div className="relative w-full max-w-[440px]">
      <div
        aria-hidden="true"
        className="border-border bg-background/50 absolute -top-4 -right-4 hidden h-full w-full rounded-2xl border xl:block"
      />
      <figure className="border-border bg-background relative rounded-2xl border p-2 shadow-[0_24px_60px_-28px_rgba(16,17,18,0.32),0_2px_8px_rgba(16,17,18,0.04)]">
        <div className="flex items-center justify-between gap-3 px-3 pt-2.5 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-foreground text-[13px] font-semibold tracking-[-0.01em]">
              Directory
            </span>
            <span className="border-border bg-surface text-ink-muted rounded-full border px-2 py-0.5 font-mono text-[10px] leading-4 font-medium">
              12 people
            </span>
          </div>
          <span
            aria-hidden="true"
            className="border-border bg-surface text-ink-muted hidden h-7 w-32 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] sm:flex"
          >
            <Search className="size-3" />
            Search people
          </span>
        </div>

        <div className="border-border overflow-hidden rounded-xl border">
          {PREVIEW_ROWS.map((row, index) => (
            <div
              key={row.email}
              className="border-border flex items-center gap-3 border-b px-3 py-2.5 last:border-b-0"
            >
              <span
                aria-hidden="true"
                className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${TINTS[index % TINTS.length]}`}
              >
                {row.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-foreground block truncate text-[13px] leading-4 font-medium">
                  {row.name}
                </span>
                <span className="text-ink-muted block truncate text-[11.5px] leading-4">
                  {row.email}
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10.5px] leading-4 font-medium ${ROLE_TONES[row.role]}`}
              >
                {row.role}
              </span>
            </div>
          ))}
        </div>

        <figcaption className="text-ink-muted flex items-center justify-between px-3 pt-3 pb-1.5 text-[11px]">
          <span>Showing 1–6 of 12</span>
          <span className="flex items-center gap-1.5">
            <span className="border-border bg-background text-ink-muted inline-flex size-6 items-center justify-center rounded-md border">
              <ChevronLeft aria-hidden="true" className="size-3" />
            </span>
            <span className="bg-surface-strong text-foreground rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium">
              1 / 2
            </span>
            <span className="border-border bg-background text-ink-soft inline-flex size-6 items-center justify-center rounded-md border">
              <ChevronRight aria-hidden="true" className="size-3" />
            </span>
          </span>
        </figcaption>
      </figure>

      <div className="border-border bg-background absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl border px-3 py-2 shadow-[0_12px_28px_-12px_rgba(16,17,18,0.28)] sm:flex">
        <ShieldCheck aria-hidden="true" className="text-accent size-4" />
        <span className="text-foreground text-[12px] font-medium">
          Session kept in an httpOnly cookie
        </span>
      </div>
    </div>
  );
}

/** Right-hand editorial panel shown on large screens beside the auth forms. */
export function BrandPanel() {
  return (
    <aside className="border-border bg-surface relative hidden overflow-hidden border-l lg:flex lg:flex-col">
      <div
        aria-hidden="true"
        className="bg-dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_25%_15%,black,transparent_72%)] opacity-70"
      />
      <div
        aria-hidden="true"
        className="bg-accent/[0.06] pointer-events-none absolute top-1/4 -right-28 size-[420px] rounded-full blur-3xl"
      />

      <div className="relative flex flex-1 items-center px-12 py-12 xl:px-20">
        <div className="mx-auto w-full max-w-[520px]">
          <p className="eyebrow">Back-office · People directory</p>
          <h2 className="text-foreground mt-5 max-w-[430px] font-serif text-[40px] leading-[1.07] font-medium tracking-[-0.02em] text-balance xl:text-[48px]">
            The people directory, <em className="text-accent italic">without</em> the
            busywork.
          </h2>
          <p className="text-ink-soft mt-5 max-w-[430px] text-[15px] leading-6">
            Roster keeps everyday admin calm: a tidy page of people, quick edits, and a
            theme that follows you. Built on Next.js and the ReqRes API.
          </p>

          <div className="mt-9">
            <DirectoryPreview />
          </div>

          <ul className="mt-12 grid gap-2.5">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="text-ink-soft flex items-start gap-2.5 text-[13.5px] leading-5"
              >
                <span className="bg-accent-soft text-accent-soft-foreground mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full">
                  <Check aria-hidden="true" className="size-2.5" strokeWidth={3} />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-border relative border-t px-12 py-5 xl:px-20">
        <p className="text-ink-muted mx-auto max-w-[520px] font-mono text-[10.5px] leading-4 font-medium tracking-[0.08em] uppercase">
          No setup · Works with the public ReqRes demo
        </p>
      </div>
    </aside>
  );
}
