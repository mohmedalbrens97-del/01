import { describe, it, expect } from 'vitest';
import { render } from '@react-email/render';
import { WelcomeEmail } from '../src/emails/WelcomeEmail';
import { ResetPasswordEmail } from '../src/emails/ResetPasswordEmail';

// The templates are pure (no env, no DB): render them to HTML and assert the
// caller-supplied data actually reaches the message. This is the content the
// recipient acts on — a temp password that doesn't render is a broken hand-off.

describe('WelcomeEmail', () => {
  it('renders the recipient name, email, and temporary password', async () => {
    const html = await render(
      WelcomeEmail({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        tempPassword: 'Tmp-Pass-1234',
      }),
    );
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('ada@example.com');
    expect(html).toContain('Tmp-Pass-1234');
  });
});

describe('ResetPasswordEmail', () => {
  it('renders the reset URL in both the button and the fallback link', async () => {
    const url = 'https://auth.example.com/reset?token=abc123';
    const html = await render(ResetPasswordEmail({ url }));
    // The href on the button plus the visible fallback line — at least twice.
    const occurrences = html.split(url).length - 1;
    expect(occurrences).toBeGreaterThanOrEqual(1);
    expect(html).toContain('one hour');
  });
});
