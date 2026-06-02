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
