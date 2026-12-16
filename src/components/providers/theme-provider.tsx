"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  applyResolvedTheme,
  isTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type Theme,
} from "@/lib/theme";

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Tiny external store for the appearance preference. localStorage is the
 * source of truth (so closing and reopening the app keeps the choice); a
 * module-level fallback keeps it working when storage is blocked.
 */
const listeners = new Set<() => void>();
let fallbackTheme: Theme = "system";
let storageUnavailable = false;

function emitThemeChange(): void {
  for (const listener of [...listeners]) listener();
}

function subscribeToTheme(callback: () => void): () => void {
  listeners.add(callback);
  if (typeof window === "undefined") return () => listeners.delete(callback);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    emitThemeChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): Theme {
  if (storageUnavailable) return fallbackTheme;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(raw) ? raw : "system";
  } catch {
    return fallbackTheme;
  }
}

function getThemeServerSnapshot(): Theme {
  return "system";
}

function persistTheme(next: Theme): void {
  fallbackTheme = next;
  if (storageUnavailable) {
    emitThemeChange();
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    storageUnavailable = true;
  }
  emitThemeChange();
}

function readSystemPrefersDark(): boolean {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false;
}

function subscribeToSystem(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener?.("change", callback);
  return () => media.removeEventListener?.("change", callback);
}

function getSystemServerSnapshot(): boolean {
  return false;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystem,
    readSystemPrefersDark,
    getSystemServerSnapshot,
  );
  const resolvedTheme = resolveTheme(theme, systemPrefersDark);

  // Keep the <html> classes in sync with the store. The inline head script
  // applies the same values before first paint to avoid a theme flash.
  useEffect(() => {
    applyResolvedTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((next: Theme) => {
    persistTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    persistTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme, toggleTheme }),
    [resolvedTheme, setTheme, theme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeProvider");
  }
  return context;
}
