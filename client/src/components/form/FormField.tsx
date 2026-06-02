import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/form/FieldError';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}

// One labeled form row: label + control + validation message. The control is
// passed as children so each page keeps ownership of it (type, autoComplete,
// aria-invalid, and react-hook-form's register spread). Control-agnostic — works
// for Input, PasswordInput, and a native <select>.
//
// The row sits on its own panel — a lighter surface than the teal card around
// it, so the label + field read as a distinct group. It darkens on hover, and
// darkens further (with a teal border) via focus-within while the field is
// "selected", i.e. the user is typing in it.
export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  return (
    <div className="space-y-2 rounded-lg border border-teal-500/15 bg-background p-3 transition-colors hover:bg-muted/60 focus-within:border-teal-500/40 focus-within:bg-teal-500/10">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
    </div>
  );
}
