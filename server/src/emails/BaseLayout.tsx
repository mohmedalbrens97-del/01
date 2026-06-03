import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import type { ReactNode } from 'react';

// Shared shell for every transactional email. Branding is deliberately minimal
// for now — CLAUDE.md notes the company will supply a branded sample later, at
// which point only this layout needs to change. The teal accent mirrors the
// app's brand theme.
const main = { backgroundColor: '#f1f5f9', fontFamily: 'Arial, sans-serif' };
const container = {
  margin: '0 auto',
  padding: '24px',
  maxWidth: '520px',
  backgroundColor: '#ffffff',
  borderRadius: '8px',
};
const brand = { color: '#0d9488', fontSize: '20px', fontWeight: 'bold' as const };
const footer = { color: '#94a3b8', fontSize: '12px', marginTop: '8px' };

export interface BaseLayoutProps {
  // Inbox preview line (hidden in the body).
  preview: string;
  children: ReactNode;
}

export function BaseLayout({ preview, children }: BaseLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section>
            <Heading style={brand}>HR Portal</Heading>
          </Section>
          {children}
          <Hr />
          <Text style={footer}>
            This is an automated message from HR Portal. Please do not reply to
            this email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
