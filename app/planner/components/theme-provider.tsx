"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  DEFAULT_THEME_STATE,
  PREFERRED_DARK_THEME_STORAGE_KEY,
  PREFERRED_LIGHT_THEME_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyThemeSelection,
  getCounterpartTheme,
  getThemeMode,
  resolveThemeState,
  type DarkThemeId,
  type LightThemeId,
  type ThemeId,
  type ThemeMode,
  type ThemeState,
} from "@/lib/themes";

const THEME_CHANGE_EVENT = "themechange";

interface ThemeContextType {
  theme: ThemeId;
  mode: ThemeMode;
  preferredLight: LightThemeId;
  preferredDark: DarkThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

let cachedThemeState: ThemeState = DEFAULT_THEME_STATE;

function getStoredThemeState(): ThemeState {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_STATE;
  }

  const next = resolveThemeState(localStorage);
  if (
    cachedThemeState.theme === next.theme &&
    cachedThemeState.preferredLight === next.preferredLight &&
    cachedThemeState.preferredDark === next.preferredDark
  ) {
    return cachedThemeState;
  }

  cachedThemeState = next;
  return cachedThemeState;
}

function subscribeToThemeChanges(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

function applyThemeToDocument(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle(
    "dark",
    getThemeMode(theme) === "dark"
  );
}

function persistTheme(newTheme: ThemeId) {
  const next = applyThemeSelection(getStoredThemeState(), newTheme);
  localStorage.setItem(THEME_STORAGE_KEY, next.theme);
  localStorage.setItem(PREFERRED_LIGHT_THEME_STORAGE_KEY, next.preferredLight);
  localStorage.setItem(PREFERRED_DARK_THEME_STORAGE_KEY, next.preferredDark);
  applyThemeToDocument(next.theme);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

function isTypeableElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable ||
    target.closest('[contenteditable="true"], [role="textbox"]') !== null
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeToThemeChanges,
    getStoredThemeState,
    () => DEFAULT_THEME_STATE
  );

  const mode = getThemeMode(state.theme);

  useEffect(() => {
    applyThemeToDocument(state.theme);
  }, [state.theme]);

  const setTheme = useCallback((newTheme: ThemeId) => {
    persistTheme(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    persistTheme(getCounterpartTheme(getStoredThemeState()));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";

      if (
        event.defaultPrevented ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        key !== "d" ||
        isTypeableElement(event.target)
      ) {
        return;
      }

      toggleTheme();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleTheme]);

  const contextValue = useMemo(
    () => ({
      theme: state.theme,
      mode,
      preferredLight: state.preferredLight,
      preferredDark: state.preferredDark,
      setTheme,
      toggleTheme,
    }),
    [state, mode, setTheme, toggleTheme]
  );

  // The script in layout.tsx handles the initial theme to prevent flash
  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = use(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
