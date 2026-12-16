import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type InputProps = ComponentPropsWithRef<"input">;

export function Input({ className, type = "text", ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "border-border bg-background text-foreground placeholder:text-ink-muted hover:border-border-strong focus:border-accent focus:ring-accent/18 disabled:bg-surface aria-invalid:border-danger aria-invalid:focus:border-danger aria-invalid:focus:ring-danger/15 flex h-11 w-full rounded-[10px] border px-3.5 text-sm shadow-[0_1px_2px_rgba(16,17,18,0.04)] transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--ease-snap)] outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:opacity-65",
        className,
      )}
      {...props}
    />
  );
}
