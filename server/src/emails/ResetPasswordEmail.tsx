import { Button, Section, Text } from '@react-email/components';
import { BaseLayout } from './BaseLayout.js';

const heading = { fontSize: '16px', color: '#0f172a' };
const body = { fontSize: '14px', color: '#334155', lineHeight: '22px' };
const button = {
  display: 'inline-block',
  padding: '10px 20px',
  backgroundColor: '#0d9488',
  color: '#ffffff',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold' as const,
  textDecoration: 'none',
};
const fallback = { fontSize: '12px', color: '#64748b', wordBreak: 'break-all' as const };

export interface ResetPasswordEmailProps {
  url: string;
}

// Sent when a user requests a self-service password reset: delivers the 1-hour
// reset link. The link points at the auth server, which validates the token and
// redirects the browser to the client reset page.
export function ResetPasswordEmail({ url }: ResetPasswordEmailProps) {
  return (
    <BaseLayout preview="Reset your HR Portal password">
      <Text style={heading}>Reset your password</Text>
      <Text style={body}>
        We received a request to reset your HR Portal password. Click the button
        below to choose a new one. This link is valid for one hour.
      </Text>
      <Section style={{ margin: '16px 0' }}>
        <Button href={url} style={button}>
          Reset password
        </Button>
      </Section>
      <Text style={body}>
        If the button doesn&apos;t work, copy and paste this link into your
        browser:
      </Text>
      <Text style={fallback}>{url}</Text>
      <Text style={body}>
        If you didn&apos;t request this, you can safely ignore this email — your
        password won&apos;t change.
      </Text>
    </BaseLayout>
  );
}
