"use client";

import { Toaster } from "sonner";
import { useTheme } from "./theme-provider";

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
            "!rounded-xl !border !border-border !bg-background !font-sans !text-[13px] !text-foreground !shadow-popover",
          description: "!text-ink-muted",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-surface-strong !text-foreground",
          closeButton: "!border-border !bg-background !text-ink-muted",
        },
      }}
    />
  );
}
