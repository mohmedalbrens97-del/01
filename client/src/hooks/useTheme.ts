import { useCallback, useEffect, useState } from 'react';
import {
  Theme,
  type ResolvedTheme,
  applyTheme,
  getStoredTheme,
  resolveTheme,
  storeTheme,
} from '@/lib/theme';

interface ThemeViewModel {
  /** The selected mode (may be `System`). */
  theme: Theme;
  /** What the document is actually painted as right now. */
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

// Controller for the theme picker. The `dark` class is already correct on first
// paint (index.html inline script), so this seeds from the stored mode and only
// re-applies on explicit changes or — while on `System` — when the OS preference
// flips, keeping the app in sync with the OS live.
export function useTheme(): ThemeViewModel {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    storeTheme(next);
    applyTheme(next);
  }, []);

  useEffect(() => {
    if (theme !== Theme.System) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme(Theme.System);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  return { theme, resolvedTheme: resolveTheme(theme), setTheme };
}
