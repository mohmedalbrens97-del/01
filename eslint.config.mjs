// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import security from 'eslint-plugin-security';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';

/**
 * Flat ESLint config for the HR Portal monorepo (npm workspaces).
 * One config at the root; rule sets are scoped per workspace via `files`.
 * Run from the repo root (`npm run lint`) to cover everything, or from
 * inside a workspace (`npm run lint -w client`) — ESLint resolves this
 * config by walking up the directory tree.
 */
export default tseslint.config(
  // 1. Never lint build output, deps, generated or report artifacts.
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '**/generated/**', // Prisma client output, etc.
      '**/*.tsbuildinfo', // TS incremental build cache
      '**/vite.config.js', // stray compiled output of vite.config.ts
      '**/vite.config.d.ts',
    ],
  },

  // 2. Baseline for all JS/TS across the repo, with TYPE-AWARE TS rules.
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  // 2b. Type-aware wiring: `projectService` auto-resolves the nearest
  //     tsconfig.json per file (client/tsconfig.json, server/tsconfig.json).
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // 2c. Plain JS / config files have no type information — disable the
  //     type-checked rules for them so they don't require a tsconfig.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // 3. Security lint (eslint-plugin-security) — whole repo.
  security.configs.recommended,

  // 4. Client: React + browser environment.
  {
    files: ['client/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // React event handlers (onClick/onSubmit) and react-hook-form's
      // handleSubmit legitimately pass promise-returning fns to JSX
      // attributes; keep the check everywhere else (e.g. array callbacks).
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },

  // 4b. shadcn/ui components are vendored/generated and intentionally
  //     co-export variant helpers with the component — exempt them.
  {
    files: ['client/src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },

  // 4c. Client tests: Vitest mocks cast their test doubles through `unknown`
  //     (mocked sessions, auth-client fns, mutation callbacks), which inherently
  //     fights the type-aware "unsafe"/assertion rules — same trade-off as the
  //     server tests below. Keep syntactic linting; `tsc --noEmit` (these files
  //     are in client/tsconfig.json) still fully type-checks them.
  {
    files: ['client/**/*.test.{ts,tsx}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // 5. Server: Node environment.
  {
    files: ['server/**/*.{ts,js}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // 5b. Server tests: Vitest test doubles (mocked req/res/next, cast through
  //     `unknown`) inherently fight the type-aware "unsafe"/assertion rules.
  //     Keep syntactic linting but drop type-aware checks here; `tsc --noEmit`
  //     still type-checks these files (they're in server/tsconfig.json).
  {
    files: ['server/test/**/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // 5c. Playwright e2e specs: every step reads untyped JSON from the API
  //     (`await res.json()` is `any` by contract), so the type-aware "unsafe"
  //     rules fire on every assertion — the same trade-off as the Vitest test
  //     doubles above. Keep syntactic linting; the specs are validated by
  //     running them, not by type-aware lint.
  {
    files: ['e2e/**/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // 6. Build / config files run under Node. The `.ts` ones (e.g.
  //    playwright.config.ts) aren't owned by any workspace tsconfig, so
  //    disable type-aware parsing/rules for config files — otherwise the
  //    type-aware project service errors that it can't find them in a project.
  {
    files: ['**/*.config.{js,mjs,cjs,ts}', 'eslint.config.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // 7. MUST be last: turn off ESLint stylistic rules that conflict with
  //    Prettier, so formatting is owned solely by Prettier.
  prettier,
);
