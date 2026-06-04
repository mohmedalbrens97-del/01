// Light/dark theme handling. Class-based: a `dark` class on <html> activates the
// `.dark` token block in index.css (Tailwind's `@custom-variant dark`). The
// chosen mode is persisted and applied before first paint by the inline script
// in index.html — this module is the source of truth that script mirrors.

// The three selectable modes. Const-object + union (project convention) so the
// set has one home and adding a mode is a single edit that the rest derives from.
export const Theme = {
  Light: 'light',
  Dark: 'dark',
  System: 'system',
} as const;
export type Theme = (typeof Theme)[keyof typeof Theme];

// What the document is actually painted as once `System` is resolved.
export type ResolvedTheme = typeof Theme.Light | typeof Theme.Dark;

export const THEME_STORAGE_KEY = 'hr-portal-theme';

const THEMES = Object.values(Theme);

function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as string[]).includes(value);
}

/** The persisted mode, or `System` when nothing valid is stored. */
export function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : Theme.System;
  } catch {
    return Theme.System;
  }
}

/** Persist the chosen mode. Best-effort — storage may be unavailable. */
export function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* ignore */
  }
}

/** The OS-level preference. */
export function getSystemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? Theme.Dark
    : Theme.Light;
}

/** Resolve a mode (following the OS when `System`) to the painted theme. */
export function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === Theme.System ? getSystemTheme() : theme;
}

/** Toggle the `dark` class on <html> to match the resolved theme. */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle(
    'dark',
    resolveTheme(theme) === Theme.Dark,
  );
}
