export const THEME_STORAGE_KEY = "roster-theme";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(theme: Theme, systemPrefersDark: boolean): ResolvedTheme {
  if (theme === "system") return systemPrefersDark ? "dark" : "light";
  return theme;
}

export function applyResolvedTheme(
  resolved: ResolvedTheme,
  doc: Document = document,
): void {
  const root = doc.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  root.dataset.theme = resolved;
}

const NO_TRANSITIONS_CSS =
  "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}";

export function disableTransitions(): () => void {
  if (typeof document === "undefined") return () => {};
  const style = document.createElement("style");
  style.appendChild(document.createTextNode(NO_TRANSITIONS_CSS));
  document.head.appendChild(style);
  return () => {
    void window.getComputedStyle(document.body).opacity;
    setTimeout(() => style.remove(), 1);
  };
}

export function applyTheme(
  theme: Theme,
  resolved: ResolvedTheme,
  doc: Document = document,
  options: { suppressTransitions?: boolean } = {},
): void {
  const enableTransitions = options.suppressTransitions
    ? disableTransitions()
    : () => {};
  applyResolvedTheme(resolved, doc);
  doc.documentElement.dataset.themePreference = theme;
  enableTransitions();
}

export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var raw=localStorage.getItem(k);var theme=raw==="light"||raw==="dark"||raw==="system"?raw:"system";var dark=theme==="dark"||(theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var el=document.documentElement;el.classList.toggle("dark",dark);el.style.colorScheme=dark?"dark":"light";el.dataset.theme=dark?"dark":"light";el.dataset.themePreference=theme;}catch(e){}})();`;
