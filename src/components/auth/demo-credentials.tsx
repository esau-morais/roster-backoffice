"use client";

import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const DEMO_EMAIL = "eve.holt@reqres.in";
export const DEMO_PASSWORD = "cityslicka";

const PULSE_KEYFRAMES: Keyframe[] = [
  { outline: "2px solid transparent", outlineOffset: "0px" },
  { outline: "2px solid var(--ring)", outlineOffset: "3px", offset: 0.4 },
  { outline: "2px solid transparent", outlineOffset: "6px" },
];

export function focusSubmit(button: HTMLButtonElement | null): void {
  if (!button) return;
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: "nearest" });
}

export function pulseSubmit(button: HTMLButtonElement | null): void {
  if (!button || typeof button.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  button.animate(PULSE_KEYFRAMES, {
    duration: 700,
    easing: "ease-out",
  });
}

interface DemoCredentialsProps {
  filled: boolean;
  nextStep: string;
  onClick: () => void;
}

export function DemoCredentials({ filled, nextStep, onClick }: DemoCredentialsProps) {
  return (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-foreground text-[13px] leading-5 font-medium">
          Just exploring?
        </p>
        <p className="text-ink-muted font-mono text-[11px] leading-4" hidden={filled}>
          <span className="block sm:inline">{DEMO_EMAIL}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            {" · "}
          </span>
          <span className="block sm:inline">{DEMO_PASSWORD}</span>
        </p>
        <p className="text-ink-soft text-[12px] leading-4" aria-live="polite">
          {filled ? nextStep : null}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onClick}
        className="shrink-0 self-start sm:self-auto"
      >
        {filled ? (
          <Check aria-hidden="true" className="text-success size-3.5" />
        ) : (
          <Sparkles aria-hidden="true" className="text-accent size-3.5" />
        )}
        {filled ? "Demo details added" : "Use demo credentials"}
      </Button>
    </div>
  );
}
