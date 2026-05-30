// Transactional email. Stubbed to the dev console for now — Phase 4 wires
// Resend + React Email templates. Mirrors the dev-logging pattern used by
// Better Auth's sendResetPassword in lib/auth.ts.

import { env } from '../config/env.js';

interface WelcomeEmailParams {
  email: string;
  name: string;
  tempPassword: string;
}

// Sent when an admin creates an account: delivers the temporary password the
// new hire uses for their first (force-change) login.
export function sendWelcomeEmail(params: WelcomeEmailParams): void {
  if (env.NODE_ENV !== 'production') {
    console.log(
      `[DEV] Welcome email → ${params.email}: temporary password ${params.tempPassword}`,
    );
  }
  // Phase 4: send via Resend with a branded welcome template (uses params.name).
}

interface PasswordResetEmailParams {
  email: string;
  url: string;
}

// Sent when a user requests a self-service password reset: delivers the 1-hour
// reset link. The link points at the auth server, which validates the token and
// redirects the browser to the client reset page.
export function sendPasswordResetEmail(params: PasswordResetEmailParams): void {
  if (env.NODE_ENV !== 'production') {
    console.log(`[DEV] Password reset → ${params.email}: ${params.url}`);
  }
  // Phase 4: send via Resend with a branded reset template.
}
