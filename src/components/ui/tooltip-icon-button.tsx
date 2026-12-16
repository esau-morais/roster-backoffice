"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface TooltipIconButtonProps extends Omit<
  ComponentProps<typeof Button>,
  "aria-disabled" | "title"
> {
  tooltip: string;
  unavailable?: boolean;
}

export function TooltipIconButton({
  tooltip,
  unavailable = false,
  onClick,
  className,
  children,
  ...props
}: TooltipIconButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip.Root
      open={open}
      onOpenChange={(next, details) => {
        if (!next && unavailable && details.reason === "trigger-press") return;
        setOpen(next);
      }}
    >
      <Tooltip.Trigger
        render={
          <Button
            {...props}
            aria-disabled={unavailable || undefined}
            className={cn(
              className,
              unavailable &&
                "hover:text-ink-soft cursor-not-allowed opacity-55 hover:bg-transparent active:translate-y-0",
            )}
            onClick={(event) => {
              if (unavailable) {
                event.preventDefault();
                setOpen(true);
                return;
              }
              onClick?.(event);
            }}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={6} className="z-50">
          <Tooltip.Popup className="border-border bg-background text-foreground shadow-popover rounded-lg border px-2.5 py-1.5 text-[12px] leading-4 font-medium transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
            {tooltip}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
