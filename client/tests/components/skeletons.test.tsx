import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';

import { TableRowsSkeleton } from '@/components/skeletons';

describe('TableRowsSkeleton', () => {
  it('renders one row per `rows` with a placeholder per column', () => {
    render(
      <table>
        <tbody>
          <TableRowsSkeleton
            rows={3}
            columns={[{ width: 'w-32', avatar: true }, { width: 'w-16' }]}
          />
        </tbody>
      </table>,
    );

    const rows = document.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
    // 2 columns, the first an avatar column (circle + bar) → 3 skeletons/row.
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(9);
  });
});
