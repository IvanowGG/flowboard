import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export const THEME_KEY = 'flowboard:theme';

const media = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

/** `?theme=light|dark` in the URL overrides the saved preference (handy for links and screenshots). */
function readPreference(): ThemePreference {
  const fromUrl = new URLSearchParams(window.location.search).get('theme');
  if (fromUrl === 'light' || fromUrl === 'dark') return fromUrl;
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') return preference;
  return media()?.matches ? 'dark' : 'light';
}

/** Light/dark/system theme, persisted and applied as `data-theme` on <html>. */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readPreference);
  const [resolved, setResolved] = useState(() => resolveTheme(preference));

  useEffect(() => {
    const apply = () => {
      const theme = resolveTheme(preference);
      setResolved(theme);
      document.documentElement.dataset.theme = theme;
    };
    apply();
    try {
      localStorage.setItem(THEME_KEY, preference);
    } catch {
      /* storage unavailable */
    }
    const query = media();
    if (preference !== 'system' || !query) return;
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [preference]);

  const toggle = useCallback(() => {
    setPreference((current) => (resolveTheme(current) === 'dark' ? 'light' : 'dark'));
  }, []);

  return { preference, resolved, setPreference, toggle };
}
