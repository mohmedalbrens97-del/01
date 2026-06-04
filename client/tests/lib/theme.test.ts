import { describe, it, expect, beforeEach } from 'vitest';

import {
  Theme,
  THEME_STORAGE_KEY,
  applyTheme,
  getStoredTheme,
  getSystemTheme,
  resolveTheme,
  storeTheme,
} from '@/lib/theme';

// Point window.matchMedia at a fixed OS preference for the test.
function mockSystem(prefersDark: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: prefersDark,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  mockSystem(false);
});

describe('lib/theme', () => {
  it('defaults to System when nothing is stored', () => {
    expect(getStoredTheme()).toBe(Theme.System);
  });

  it('reads a valid stored mode and ignores junk', () => {
    localStorage.setItem(THEME_STORAGE_KEY, Theme.Dark);
    expect(getStoredTheme()).toBe(Theme.Dark);

    localStorage.setItem(THEME_STORAGE_KEY, 'nonsense');
    expect(getStoredTheme()).toBe(Theme.System);
  });

  it('persists the chosen mode', () => {
    storeTheme(Theme.Light);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('reads the OS preference via matchMedia', () => {
    mockSystem(true);
    expect(getSystemTheme()).toBe(Theme.Dark);
    mockSystem(false);
    expect(getSystemTheme()).toBe(Theme.Light);
  });

  it('resolves System to the OS preference, others to themselves', () => {
    mockSystem(true);
    expect(resolveTheme(Theme.System)).toBe(Theme.Dark);
    expect(resolveTheme(Theme.Light)).toBe(Theme.Light);
    expect(resolveTheme(Theme.Dark)).toBe(Theme.Dark);
  });

  it('toggles the dark class on <html> to match the resolved theme', () => {
    applyTheme(Theme.Dark);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    applyTheme(Theme.Light);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    mockSystem(true);
    applyTheme(Theme.System);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
