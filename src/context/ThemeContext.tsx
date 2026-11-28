import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark';
export type StyleTheme = 'civic' | 'emerald' | 'saffron' | 'royal';

export const STYLE_THEMES: { id: StyleTheme; label: string; swatch: string }[] = [
  { id: 'civic', label: 'Civic Navy', swatch: '#1e4b8f' },
  { id: 'emerald', label: 'Emerald Seva', swatch: '#047857' },
  { id: 'saffron', label: 'Saffron Heritage', swatch: '#c2410c' },
  { id: 'royal', label: 'Royal Indigo', swatch: '#4338ca' },
];

const THEME_STORAGE_KEY = 'sunosaathi-theme';
const STYLE_THEME_STORAGE_KEY = 'sunosaathi-style-theme';

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  styleTheme: StyleTheme;
  setTheme: (theme: ThemeMode) => void;
  setStyleTheme: (style: StyleTheme) => void;
  toggleTheme: () => void;
  styleThemes: typeof STYLE_THEMES;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore
    }
    return 'light';
  });

  const [styleTheme, setStyleThemeState] = useState<StyleTheme>(() => {
    try {
      const saved = localStorage.getItem(STYLE_THEME_STORAGE_KEY) as StyleTheme | null;
      if (saved && STYLE_THEMES.some((s) => s.id === saved)) return saved;
    } catch {
      // Ignore
    }
    return 'civic';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-style-theme', styleTheme);
    try {
      localStorage.setItem(STYLE_THEME_STORAGE_KEY, styleTheme);
    } catch {
      // Ignore
    }
  }, [styleTheme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const setStyleTheme = useCallback((next: StyleTheme) => {
    setStyleThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        styleTheme,
        setTheme,
        setStyleTheme,
        toggleTheme,
        styleThemes: STYLE_THEMES,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
