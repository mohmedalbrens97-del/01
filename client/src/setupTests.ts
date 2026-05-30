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
