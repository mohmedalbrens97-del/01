import { Section, Text } from '@react-email/components';
import { BaseLayout } from './BaseLayout.js';

const heading = { fontSize: '16px', color: '#0f172a' };
const body = { fontSize: '14px', color: '#334155', lineHeight: '22px' };
const credBox = {
  margin: '16px 0',
  padding: '12px 16px',
  backgroundColor: '#f8fafc',
  borderRadius: '6px',
  fontSize: '14px',
  color: '#0f172a',
};
const label = { color: '#64748b', fontSize: '12px' };
const value = { fontFamily: 'monospace', fontSize: '15px', fontWeight: 'bold' as const };

export interface WelcomeEmailProps {
  name: string;
  email: string;
  tempPassword: string;
}

// Sent when an admin creates an account: delivers the temporary password the
// new hire uses for their first (force-change) login.
export function WelcomeEmail({ name, email, tempPassword }: WelcomeEmailProps) {
  return (
    <BaseLayout preview="Your HR Portal account is ready">
      <Text style={heading}>Welcome, {name}!</Text>
      <Text style={body}>
        An HR Portal account has been created for you. Sign in with the
        temporary password below — you&apos;ll be asked to set a new password on
        your first login.
      </Text>
      <Section style={credBox}>
        <Text style={label}>Email</Text>
        <Text style={value}>{email}</Text>
        <Text style={label}>Temporary password</Text>
        <Text style={value}>{tempPassword}</Text>
      </Section>
      <Text style={body}>
        For your security, please sign in and change this password as soon as
        possible.
      </Text>
    </BaseLayout>
  );
}
