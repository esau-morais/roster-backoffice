export const modalBackdropClass =
  "bg-overlay fixed inset-0 z-40 min-h-dvh transition-opacity duration-200 ease-[var(--ease-soft)] data-ending-style:opacity-0 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute";

export const modalPopupClass =
  "border-border bg-background text-foreground fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-2xl border p-6 shadow-[0_24px_64px_-16px_rgba(16,17,18,0.35),0_4px_12px_rgba(16,17,18,0.08)] outline-hidden transition-[scale,opacity] duration-200 ease-[var(--ease-snap)] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0 sm:p-7";

export const modalTitleClass =
  "text-foreground text-[19px] leading-7 font-semibold tracking-[-0.02em] break-words";

export const modalDescriptionClass =
  "text-ink-soft mt-1.5 text-sm leading-6 text-pretty break-words";
