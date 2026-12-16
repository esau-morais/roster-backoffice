import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

/**
 * Roster mark: an ink tile holding a three-row "roster" glyph with one cobalt
 * dot. Colours flip with the theme tokens so it reads on light and dark.
 */
export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 28 28"
        aria-hidden="true"
        className="size-7 shrink-0"
        fill="none"
      >
        <rect width="28" height="28" rx="8" className="fill-foreground" />
        <circle cx="8.6" cy="9.2" r="1.7" fill="#5b9dff" />
        <rect
          x="12.2"
          y="8.2"
          width="7.6"
          height="2"
          rx="1"
          className="fill-background"
        />
        <circle cx="8.6" cy="14" r="1.7" className="fill-background" />
        <rect
          x="12.2"
          y="13"
          width="10"
          height="2"
          rx="1"
          className="fill-background"
        />
        <circle cx="8.6" cy="18.8" r="1.7" className="fill-background" />
        <rect
          x="12.2"
          y="17.8"
          width="5.6"
          height="2"
          rx="1"
          className="fill-background"
        />
      </svg>
      {showWordmark ? (
        <span className="text-foreground text-[17px] leading-none font-semibold tracking-[-0.025em]">
          Roster
        </span>
      ) : null}
    </span>
  );
}
