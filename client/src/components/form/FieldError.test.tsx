import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import { FieldError } from '@/components/form/FieldError';

describe('FieldError', () => {
  it('renders nothing when there is no message', () => {
    const { container } = render(<FieldError />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the message when one is present', () => {
    render(<FieldError>Email is required</FieldError>);
    expect(screen.getByText('Email is required')).toBeInTheDocument();
  });
});
