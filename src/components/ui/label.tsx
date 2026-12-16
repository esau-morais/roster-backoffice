import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type LabelProps = ComponentPropsWithRef<"label">;

export function Label({ className, ...props }: LabelProps) {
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
