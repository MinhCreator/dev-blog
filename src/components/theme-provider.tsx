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
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";

export type ColorMode = "light" | "dark" | "system";

type ModeContextValue = {
  mode: ColorMode;
  resolvedMode: "light" | "dark";
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
};

const ModeContext = createContext<ModeContextValue | null>(null);

const STORAGE_KEY = "kernel-color-mode";

// Color mode lives in localStorage and the OS color scheme — both external
// systems, so they are read through useSyncExternalStore instead of effects.
const modeListeners = new Set<() => void>();

function emitModeChange() {
  modeListeners.forEach((listener) => listener());
}

function subscribeToMode(callback: () => void) {
  modeListeners.add(callback);
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", callback);
  return () => {
    modeListeners.delete(callback);
    query.removeEventListener("change", callback);
  };
}

function getStoredModeSnapshot(): ColorMode | null {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "light" || stored === "dark" || stored === "system"
    ? stored
    : null;
}

function getStoredModeServerSnapshot(): ColorMode | null {
  return null;
}

function getSystemDarkSnapshot(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getSystemDarkServerSnapshot(): boolean {
  return false;
}

export function AppTheme({ children }: { children: ReactNode }) {
  const storedMode = useSyncExternalStore(
    subscribeToMode,
    getStoredModeSnapshot,
    getStoredModeServerSnapshot,
  );
  const systemIsDark = useSyncExternalStore(
    subscribeToMode,
    getSystemDarkSnapshot,
    getSystemDarkServerSnapshot,
  );

  const mode: ColorMode = storedMode ?? "system";
  const resolvedMode: "light" | "dark" =
    mode === "system" ? (systemIsDark ? "dark" : "light") : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
  }, [resolvedMode]);

  const setMode = useCallback((next: ColorMode) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    emitModeChange();
  }, []);

  const toggleMode = useCallback(() => {
    setMode(resolvedMode === "dark" ? "light" : "dark");
  }, [resolvedMode, setMode]);

  const value = useMemo(
    () => ({ mode, resolvedMode, setMode, toggleMode }),
    [mode, resolvedMode, setMode, toggleMode],
  );

  return (
    <ModeContext.Provider value={value}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        {children}
      </Theme>
    </ModeContext.Provider>
  );
}

export function useColorMode() {
  const context = useContext(ModeContext);
  if (!context) {
    throw new Error("useColorMode must be used inside AppTheme");
  }
  return context;
}
