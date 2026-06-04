/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// @fontsource packages are CSS-only side-effect imports and ship no type
// declarations; declare them so the imports in main.tsx typecheck.
declare module '@fontsource-variable/*';
