"use client";

import { Toaster } from "sonner";
import { useTheme } from "./theme-provider";

/** Sonner toasts styled with Roster tokens and kept in sync with the theme. */
export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !border !border-border !bg-background !font-sans !text-[13px] !text-foreground !shadow-[0_12px_32px_-8px_rgba(16,17,18,0.22),0_2px_6px_rgba(16,17,18,0.06)]",
          description: "!text-ink-muted",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-surface-strong !text-foreground",
          closeButton: "!border-border !bg-background !text-ink-muted",
        },
      }}
    />
  );
}
