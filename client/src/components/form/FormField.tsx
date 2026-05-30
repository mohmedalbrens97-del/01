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
export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
    </div>
  );
}
