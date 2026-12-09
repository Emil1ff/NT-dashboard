'use client';

import { ReactNode, createContext, useContext, useEffect, useSyncExternalStore } from 'react';

import { DEFAULT_THEME, resolveThemePreference } from './themeConfig';

const COOKIE_NAME = 'active_theme';
const CHANGE_EVENT = 'active-theme-change';
let fallbackTheme: string | undefined;

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function storedTheme() {
  try {
    return resolveThemePreference(localStorage.getItem(COOKIE_NAME)) ?? fallbackTheme;
  } catch {
    return fallbackTheme;
  }
}

function setActiveTheme(value: string) {
  const theme = resolveThemePreference(value);
  if (!theme) return;
  fallbackTheme = theme;
  setThemeCookie(theme);
  try {
    localStorage.setItem(COOKIE_NAME, theme);
  } catch {
    // Fall back to the in-memory choice if browser storage is restricted.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function setThemeCookie(theme: string) {
  if (typeof window === 'undefined') return;

  document.cookie = `${COOKIE_NAME}=${theme}; path=/; max-age=31536000; SameSite=Lax; ${window.location.protocol === 'https:' ? 'Secure;' : ''}`;
}

type ThemeContextType = {
  activeTheme: string;
  setActiveTheme: (theme: string) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ActiveThemeProvider({
  children,
  initialTheme
}: {
  children: ReactNode;
  initialTheme?: string;
}) {
  const themeToUse = resolveThemePreference(initialTheme) ?? DEFAULT_THEME;
  const activeTheme = useSyncExternalStore(
    subscribe,
    () => storedTheme() ?? themeToUse,
    () => themeToUse
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_NAME);
      if (saved !== activeTheme && resolveThemePreference(saved) === activeTheme) {
        localStorage.setItem(COOKIE_NAME, activeTheme);
      }
    } catch {
      // The cookie and in-memory preference still work without local storage.
    }

    // Only update if theme has changed
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme !== activeTheme) {
      setThemeCookie(activeTheme);

      // Remove existing data-theme attribute
      document.documentElement.removeAttribute('data-theme');

      // Remove any theme classes from body (cleanup)
      Array.from(document.body.classList)
        .filter((className) => className.startsWith('theme-'))
        .forEach((className) => {
          document.body.classList.remove(className);
        });

      // Set data-theme on html element
      if (activeTheme) {
        document.documentElement.setAttribute('data-theme', activeTheme);
      }
    } else {
      // Still update cookie in case it's missing
      setThemeCookie(activeTheme);
    }
  }, [activeTheme]);

  return (
    <ThemeContext.Provider value={{ activeTheme, setActiveTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeConfig() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useThemeConfig must be used within an ActiveThemeProvider');
  }
  return context;
}
