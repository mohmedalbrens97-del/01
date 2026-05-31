import { describe, it, expect } from 'vitest';

import { cn } from '@/lib/utils';

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('drops falsy values (clsx semantics)', () => {
    // Typed as boolean (not the literal `false`) so the `&& 'b'` isn't a
    // constant expression lint flags — at runtime it's still falsy and dropped.
    const off: boolean = false;
    expect(cn('a', off && 'b', undefined, null, 'c')).toBe('a c');
  });

  it('lets a later Tailwind class win a conflict (tailwind-merge semantics)', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
    expect(cn('text-sm text-destructive', 'text-lg')).toBe('text-destructive text-lg');
  });
});
