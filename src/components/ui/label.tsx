import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: ComponentPropsWithRef<"label">) {
  return (
    <label
      className={cn(
        "text-foreground text-[13px] leading-5 font-medium tracking-[-0.005em]",
        className,
      )}
      {...props}
    />
  );
}
