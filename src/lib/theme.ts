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

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readStoredTheme(storage?: ThemeStorage | null): Theme {
  try {
    const source =
      storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    const stored = source?.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function writeStoredTheme(theme: Theme, storage?: ThemeStorage | null): void {
  try {
    const target =
      storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    target?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); theming still works in memory.
  }
}

/**
 * Runs before first paint (inlined in <head>) so the selected theme survives
 * closing and reopening the app without a flash of the wrong theme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var raw=localStorage.getItem(k);var theme=raw==="light"||raw==="dark"||raw==="system"?raw:"system";var dark=theme==="dark"||(theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var el=document.documentElement;el.classList.toggle("dark",dark);el.style.colorScheme=dark?"dark":"light";el.dataset.theme=dark?"dark":"light";}catch(e){}})();`;
