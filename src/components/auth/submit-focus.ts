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
