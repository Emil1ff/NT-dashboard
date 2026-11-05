'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction
} from 'react';

type SystemTheme = 'light' | 'dark';

export interface ThemeProviderProps extends PropsWithChildren {
  attribute?: 'class' | `data-${string}`;
  defaultTheme?: string;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
  enableColorScheme?: boolean;
  storageKey?: string;
}

interface ThemeContextValue {
  themes: string[];
  theme: string;
  resolvedTheme: string;
  systemTheme: SystemTheme;
  setTheme: Dispatch<SetStateAction<string>>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const COLOR_THEMES = ['light', 'dark'];

function readSystemTheme(): SystemTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function withoutTransitions(callback: () => void) {
  const style = document.createElement('style');
  style.textContent =
    '*,*::before,*::after{transition-delay:0s!important;transition-duration:0s!important}';
  document.head.append(style);
  callback();
  void window.getComputedStyle(document.documentElement).opacity;
  requestAnimationFrame(() => style.remove());
}

export default function ThemeProvider({
  children,
  attribute = 'class',
  defaultTheme = 'system',
  enableSystem = true,
  disableTransitionOnChange = false,
  enableColorScheme = true,
  storageKey = 'theme'
}: ThemeProviderProps) {
  const [systemTheme, setSystemTheme] = useState<SystemTheme>(readSystemTheme);
  const [theme, setThemeState] = useState(() => localStorage.getItem(storageKey) ?? defaultTheme);
  const resolvedTheme = theme === 'system' && enableSystem ? systemTheme : theme;

  const setTheme = useCallback<Dispatch<SetStateAction<string>>>(
    (nextTheme) => {
      setThemeState((currentTheme) => {
        const value = typeof nextTheme === 'function' ? nextTheme(currentTheme) : nextTheme;
        localStorage.setItem(storageKey, value);
        return value;
      });
    },
    [storageKey]
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = () => setSystemTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', updateSystemTheme);
    return () => media.removeEventListener('change', updateSystemTheme);
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      if (attribute === 'class') {
        document.documentElement.classList.remove(...COLOR_THEMES);
        document.documentElement.classList.add(resolvedTheme);
      } else {
        document.documentElement.setAttribute(attribute, resolvedTheme);
      }

      if (enableColorScheme && COLOR_THEMES.includes(resolvedTheme)) {
        document.documentElement.style.colorScheme = resolvedTheme;
      }
    };

    if (disableTransitionOnChange) withoutTransitions(applyTheme);
    else applyTheme();
  }, [attribute, disableTransitionOnChange, enableColorScheme, resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      themes: enableSystem ? ['light', 'dark', 'system'] : ['light', 'dark'],
      theme,
      resolvedTheme,
      systemTheme,
      setTheme
    }),
    [enableSystem, resolvedTheme, setTheme, systemTheme, theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
