import type { ReactNode } from 'react';

// The small destructive-colored error line shown under a field or beneath a
// form. Renders nothing when there's no message, so callers can pass a possibly
// undefined error without guarding at the call site.
export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="text-sm text-destructive">{children}</p>;
}
