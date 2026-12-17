import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);
const KEY = 'preptrack_theme';

const initialTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* storage unavailable: fall through */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

// Recharts draws SVG from props, not CSS, so charts get their colours from here.
const CHART = {
  light: { grid: '#E2E8EF', tick: '#5B6878', line: '#2F5BEA', tip: '#FFFFFF', tipText: '#16202E' },
  dark: { grid: '#2A3850', tick: '#93A1B5', line: '#7C9BFF', tip: '#172131', tipText: '#E8EEF7' },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const value = useMemo(
    () => ({ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), chart: CHART[theme] }),
    [theme]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
