// Transactional email delivery seam. In production it renders a React Email
// template and sends via Resend; everywhere else (dev/test) it logs to the
// console so no API key is needed locally. Every send is best-effort and never
// throws — a mail failure must never break the action that triggered it (account
// creation, a password reset, a leave decision). Mirrors the dev-logging pattern
// the stubs used before Phase 4.

import { render } from '@react-email/render';
import type { ReactElement } from 'react';
import { Resend } from 'resend';
import { env } from '../config/env.js';
import { WelcomeEmail } from '../emails/WelcomeEmail.js';
import { ResetPasswordEmail } from '../emails/ResetPasswordEmail.js';

// Lazily constructed so importing this module never requires a key (tests, dev,
// and the production guard in config/env.ts all stay happy). Cached after first
// build.
let resendClient: Resend | null = null;
function getResend(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  resendClient ??= new Resend(env.RESEND_API_KEY);
  return resendClient;
}

interface DeliverParams {
  to: string;
  subject: string;
  react: ReactElement;
}

// The single delivery path. Production + a configured key → Resend; otherwise
// the rendered email is logged. Any failure is swallowed (logged) so callers can
// fire-and-forget without a try/catch at every site.
async function deliver({ to, subject, react }: DeliverParams): Promise<void> {
  try {
    const html = await render(react);
    const resend = getResend();

    if (env.NODE_ENV === 'production' && resend) {
      const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to,
        subject,
        html,
      });
      if (error) {
        console.error(`[email] Resend rejected message to ${to}:`, error);
      }
      return;
    }

    // Dev/test: no external send. Log enough to act on locally.
    console.log(`[DEV email] → ${to} · ${subject}`);
  } catch (err) {
    // Never let a mail failure bubble into the request path.
    console.error(`[email] Failed to send "${subject}" to ${to}:`, err);
  }
}

interface WelcomeEmailParams {
  email: string;
  name: string;
  tempPassword: string;
}

// Sent when an admin creates an account: delivers the temporary password the
// new hire uses for their first (force-change) login.
export async function sendWelcomeEmail(params: WelcomeEmailParams): Promise<void> {
  // Keep the dev hand-off visible: the temp password isn't in the rendered log
  // line above, but an admin running locally needs it.
  if (env.NODE_ENV !== 'production') {
    console.log(
      `[DEV] Welcome email → ${params.email}: temporary password ${params.tempPassword}`,
    );
  }
  await deliver({
    to: params.email,
    subject: 'Your HR Portal account is ready',
    react: WelcomeEmail({
      name: params.name,
      email: params.email,
      tempPassword: params.tempPassword,
    }),
  });
}

interface PasswordResetEmailParams {
  email: string;
  url: string;
}

// Sent when a user requests a self-service password reset: delivers the 1-hour
// reset link. The link points at the auth server, which validates the token and
// redirects the browser to the client reset page.
export async function sendPasswordResetEmail(
  params: PasswordResetEmailParams,
): Promise<void> {
  if (env.NODE_ENV !== 'production') {
    console.log(`[DEV] Password reset → ${params.email}: ${params.url}`);
  }
  await deliver({
    to: params.email,
    subject: 'Reset your HR Portal password',
    react: ResetPasswordEmail({ url: params.url }),
  });
}
