import { describe, it, expect } from 'vitest';
import { AxiosError, type AxiosResponse } from 'axios';

import {
  isNetworkError,
  getErrorStatus,
  getErrorCode,
  NETWORK_ERROR_MESSAGE,
} from '@/lib/api-error';

// An axios error that never got an HTTP response (offline / DNS / CORS abort).
function networkError(): AxiosError {
  return new AxiosError('Network Error', AxiosError.ERR_NETWORK);
}

// An axios error carrying a server response with the given status and JSON body.
function httpError(status: number, data?: unknown): AxiosError {
  const error = new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST);
  error.response = { status, data } as unknown as AxiosResponse;
  return error;
}

describe('isNetworkError', () => {
  it('is true for an axios error with no response', () => {
    expect(isNetworkError(networkError())).toBe(true);
  });

  it('is false for an axios error that has a response', () => {
    expect(isNetworkError(httpError(500))).toBe(false);
  });

  it('is false for a plain Error or a non-error value', () => {
    expect(isNetworkError(new Error('boom'))).toBe(false);
    expect(isNetworkError('nope')).toBe(false);
    expect(isNetworkError(undefined)).toBe(false);
  });
});

describe('getErrorStatus', () => {
  it('returns the response status', () => {
    expect(getErrorStatus(httpError(409))).toBe(409);
  });

  it('returns undefined for a network failure', () => {
    expect(getErrorStatus(networkError())).toBeUndefined();
  });

  it('returns undefined for a non-axios error', () => {
    expect(getErrorStatus(new Error('boom'))).toBeUndefined();
  });
});

describe('getErrorCode', () => {
  it('extracts the machine-readable code from the JSON body', () => {
    expect(getErrorCode(httpError(409, { error: 'EMAIL_TAKEN' }))).toBe('EMAIL_TAKEN');
  });

  it('returns undefined when the body has no error field', () => {
    expect(getErrorCode(httpError(400, { message: 'nope' }))).toBeUndefined();
    expect(getErrorCode(httpError(400))).toBeUndefined();
  });

  it('returns undefined for a network failure or non-axios error', () => {
    expect(getErrorCode(networkError())).toBeUndefined();
    expect(getErrorCode('nope')).toBeUndefined();
  });
});

describe('NETWORK_ERROR_MESSAGE', () => {
  it('is the user-facing offline message', () => {
    expect(NETWORK_ERROR_MESSAGE).toBe(
      'Could not reach the server. Check your connection and try again.',
    );
  });
});
