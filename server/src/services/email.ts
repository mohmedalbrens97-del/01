// Transactional email. Stubbed to the dev console for now — Phase 4 wires
// Resend + React Email templates. Mirrors the dev-logging pattern used by
// Better Auth's sendResetPassword in lib/auth.ts.

interface WelcomeEmailParams {
  email: string;
  name: string;
  tempPassword: string;
}

// Sent when an admin creates an account: delivers the temporary password the
// new hire uses for their first (force-change) login.
export function sendWelcomeEmail(params: WelcomeEmailParams): void {
  if (process.env.NODE_ENV !== 'production') {
    console.log(
      `[DEV] Welcome email → ${params.email}: temporary password ${params.tempPassword}`,
    );
  }
  // Phase 4: send via Resend with a branded welcome template (uses params.name).
}
