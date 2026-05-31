import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import { FormField } from '@/components/form/FormField';

describe('FormField', () => {
  it('labels the control it wraps', () => {
    render(
      <FormField label="Email" htmlFor="email">
        <input id="email" />
      </FormField>,
    );
    expect(screen.getByLabelText('Email')).toBe(document.getElementById('email'));
  });

  it('shows the error message only when one is provided', () => {
    const { rerender } = render(
      <FormField label="Email" htmlFor="email" error="Email is required">
        <input id="email" />
      </FormField>,
    );
    expect(screen.getByText('Email is required')).toBeInTheDocument();

    rerender(
      <FormField label="Email" htmlFor="email">
        <input id="email" />
      </FormField>,
    );
    expect(screen.queryByText('Email is required')).not.toBeInTheDocument();
  });
});
