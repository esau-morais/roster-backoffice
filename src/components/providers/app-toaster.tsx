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
          toast: "!rounded-xl !border !font-sans !text-[13px] !shadow-popover",
          default: "!border-border !bg-background !text-foreground",
          loading: "!border-border !bg-background !text-foreground",
          success:
            "!border-success/30 !bg-success-soft !text-success [&_[data-icon]]:!text-success",
          error:
            "!border-danger/30 !bg-danger-soft !text-danger [&_[data-icon]]:!text-danger",
          warning:
            "!border-warning/30 !bg-warning-soft !text-warning [&_[data-icon]]:!text-warning",
          info: "!border-accent/30 !bg-accent-soft !text-accent-soft-foreground [&_[data-icon]]:!text-accent",
          title: "!font-medium",
          description: "!text-ink-soft",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-surface-strong !text-foreground",
          closeButton: "!border-border-strong !bg-background !text-ink-soft",
        },
      }}
    />
  );
}
