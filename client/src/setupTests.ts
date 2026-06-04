import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Registers the jest-dom matchers (toBeInTheDocument, toHaveValue, …) on Vitest's
// expect and unmounts anything rendered after each test so the jsdom document
// starts clean for the next one. Lives under src/ (not test/) so the matcher type
// augmentation is picked up by the app tsconfig without changing its `include`.
afterEach(() => {
  cleanup();
});

// jsdom doesn't implement the Pointer Capture API, scrollIntoView, or
// ResizeObserver, all of which Radix UI primitives (e.g. the dropdown menu)
// call when opening. Stub them so component tests can drive those menus.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom's localStorage isn't fully functional here (e.g. `clear` is missing),
// and the theme code persists the chosen mode to it. Install a complete
// in-memory Storage when the real one is absent or incomplete.
if (
  typeof window.localStorage === 'undefined' ||
  typeof window.localStorage.clear !== 'function'
) {
  const store = new Map<string, string>();
  const mock: Storage = {
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(window, 'localStorage', {
    value: mock,
    configurable: true,
  });
}

// jsdom doesn't implement matchMedia, which the theme code (useTheme /
// lib/theme) calls to read the OS colour-scheme preference. Default to "light"
// (matches: false); individual tests can override window.matchMedia as needed.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
