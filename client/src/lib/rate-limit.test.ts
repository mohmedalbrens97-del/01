import { describe, it, expect } from 'vitest';

import { formatWait, retryAfterMessage } from '@/lib/rate-limit';

describe('formatWait', () => {
  it('renders sub-minute waits in seconds', () => {
    expect(formatWait(45)).toBe('45 seconds');
    expect(formatWait(59)).toBe('59 seconds');
  });

  it('uses the singular for one second', () => {
    expect(formatWait(1)).toBe('1 second');
  });

  it('renders a full minute as one minute', () => {
    expect(formatWait(60)).toBe('1 minute');
  });

  it('rounds partial minutes up so it never tells you to retry too early', () => {
    expect(formatWait(61)).toBe('2 minutes');
    expect(formatWait(90)).toBe('2 minutes');
    expect(formatWait(120)).toBe('2 minutes');
  });
});

describe('retryAfterMessage', () => {
  const lead = 'Too many sign-in attempts.';

  it('formats the wait from the X-Retry-After header', () => {
    const headers = new Headers({ 'X-Retry-After': '120' });
    expect(retryAfterMessage(headers, lead)).toBe(
      'Too many sign-in attempts. Please wait 2 minutes and try again.',
    );
  });

  it('formats a seconds-scale wait', () => {
    const headers = new Headers({ 'X-Retry-After': '45' });
    expect(retryAfterMessage(headers, lead)).toBe(
      'Too many sign-in attempts. Please wait 45 seconds and try again.',
    );
  });

  it('falls back to a generic wait when the header is missing', () => {
    expect(retryAfterMessage(new Headers(), lead)).toBe(
      'Too many sign-in attempts. Please wait a few minutes and try again.',
    );
  });

  it('falls back when the header is non-numeric or non-positive', () => {
    expect(retryAfterMessage(new Headers({ 'X-Retry-After': 'soon' }), lead)).toBe(
      'Too many sign-in attempts. Please wait a few minutes and try again.',
    );
    expect(retryAfterMessage(new Headers({ 'X-Retry-After': '0' }), lead)).toBe(
      'Too many sign-in attempts. Please wait a few minutes and try again.',
    );
  });
});
