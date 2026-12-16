import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-medium transition-[background-color,border-color,color,box-shadow,translate,opacity] duration-200 ease-snap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 active:translate-y-px [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary bg-linear-to-b from-white/10 to-transparent to-60% text-primary-foreground shadow-button-primary hover:bg-primary-hover hover:shadow-button-primary-hover",
        secondary:
          "bg-background text-foreground shadow-button-secondary hover:bg-surface hover:shadow-button-secondary-hover",
        ghost: "text-ink-soft hover:bg-surface-strong hover:text-foreground",
        danger:
          "bg-danger bg-linear-to-b from-white/10 to-transparent to-60% text-background shadow-button-danger hover:bg-danger-hover hover:shadow-button-danger-hover",
      },
      size: {
        sm: "h-8 rounded-[10px] px-3 text-[13px]",
        md: "h-10 px-4",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8 rounded-[10px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

interface ButtonProps
  extends ComponentPropsWithRef<"button">, VariantProps<typeof buttonVariants> {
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
