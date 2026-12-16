import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 ease-[var(--ease-snap)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 active:translate-y-px [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(16,17,18,0.12),inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-primary-hover dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]",
        secondary:
          "border border-border bg-background text-foreground shadow-[0_1px_2px_rgba(16,17,18,0.04)] hover:border-border-strong hover:bg-surface",
        outline:
          "border border-border bg-transparent text-foreground hover:border-border-strong hover:bg-surface",
        ghost: "text-ink-soft hover:bg-surface-strong hover:text-foreground",
        danger: "bg-danger text-background hover:bg-danger-hover",
      },
      size: {
        sm: "h-8 rounded-lg px-3 text-[13px]",
        md: "h-10 px-4",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends ComponentPropsWithRef<"button">, VariantProps<typeof buttonVariants> {
  /** Renders the button styles on another element, such as a link, via Base UI composition. */
  render?: useRender.RenderProp;
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  render,
  loading = false,
  disabled,
  type,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  return useRender({
    render,
    defaultTagName: "button",
    props: {
      type: render ? undefined : (type ?? "button"),
      className: classes,
      disabled: render ? undefined : disabled || loading,
      "aria-busy": loading || undefined,
      ...props,
      children: (
        <>
          {loading ? <Spinner className="size-4" /> : null}
          {children}
        </>
      ),
    },
  });
}
