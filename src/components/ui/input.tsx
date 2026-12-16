import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  type = "text",
  ...props
}: ComponentPropsWithRef<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "border-input bg-background text-foreground placeholder:text-ink-muted hover:border-ink-faint focus:border-accent focus:ring-accent/18 disabled:bg-surface aria-invalid:border-danger aria-invalid:focus:border-danger aria-invalid:focus:ring-danger/15 ease-snap shadow-control flex h-11 w-full rounded-lg border px-3.5 text-sm transition-[border-color,box-shadow,background-color] duration-200 outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:opacity-65 [@media(max-height:860px)]:h-10",
        className,
      )}
      {...props}
    />
  );
}
