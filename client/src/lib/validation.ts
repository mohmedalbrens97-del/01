import { z } from 'zod';
import { ContractType, Role, TerminationType } from '@/types';

// Shared Zod field fragments for the auth/admin forms. Each page composes these
// into its own schema (with page-specific cross-field `.refine`s). Messages are
// kept identical to what the pages rendered before extraction.

// Email rule used by Login, ForgotPassword, and CreateUser. Trim copy/paste or
// autofill whitespace, cap at the RFC 5321 length, then validate format on the
// trimmed value (which is what flows on to the server).
export const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .pipe(z.email('Enter a valid email address'));

// New-password policy used by ResetPassword and ChangePassword. Bounds (8–128)
// sit within Better Auth's password limits, so a value that passes here is never
// rejected for length by the server.
export const newPasswordField = z
  .string()
  .min(8, 'At least 8 characters')
  .max(128, 'At most 128 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[0-9]/, 'Add a number');

// Confirmation field paired with newPasswordField on the reset/change forms. The
// "do they match" check is the separate `passwordsMatch` refine below.
export const confirmPasswordField = z
  .string()
  .min(1, 'Re-enter your new password');

// Login password: min(1) only — login must accept whatever the account's password
// is; strength rules belong on the change/reset forms, not here (raising it would
// leak the policy and could reject valid logins). max(128) matches Better Auth's
// own cap and bounds the payload. No .trim(): passwords may contain leading/
// trailing spaces by design.
export const loginPasswordField = z
  .string()
  .min(1, 'Password is required')
  .max(128, 'Password is too long');

// Current-password field on the force-change form. No policy on it: it must accept
// whatever the account's existing (possibly admin-issued temp) password is. Cap
// length to bound the payload.
export const currentPasswordField = z
  .string()
  .min(1, 'Enter your current password')
  .max(128);

// Full-name field for admin-created accounts (CreateUser).
export const nameField = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(100, 'Name is too long');

// Role selection for admin-created accounts (CreateUser). Derived from the Role
// const-object so the validator and the union type share one source of truth.
export const roleField = z.enum([Role.Employee, Role.Manager, Role.Admin]);

// Cross-field rule for the reset/change forms: the new password and its
// confirmation must match. Exported as predicate + params so a page can spread it
// into `.refine(passwordsMatch, passwordsMatchError)`.
export const passwordsMatch = (data: {
  newPassword: string;
  confirmNewPassword: string;
}) => data.newPassword === data.confirmNewPassword;

export const passwordsMatchError = {
  message: 'Passwords do not match',
  path: ['confirmNewPassword'],
};

// ── Employee Records (Phase 2) ────────────────────────────────────────────
// Fragments for the Edit Profile form, mirroring server/src/validation/
// employees.schema.ts. The edit form composes these; an empty string means
// "clear this field" (the page maps '' → null before sending), so the
// optional/clearable fields below tolerate ''.

export const phoneField = z.string().trim().max(30, 'Phone is too long');

export const jobTitleField = z
  .string()
  .trim()
  .max(100, 'Job title is too long');

// Photo URL (no upload in MVP). Empty is allowed (clears the photo).
export const photoUrlField = z
  .string()
  .trim()
  .max(2048, 'URL is too long')
  .refine(
    (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
    'Enter a valid URL (http/https)',
  );

// hireDate comes from <input type="date"> as 'YYYY-MM-DD' (or '' when unset).
export const hireDateField = z
  .string()
  .refine(
    (v) => v === '' || !Number.isNaN(Date.parse(v)),
    'Enter a valid date',
  );

// Contract type, derived from the ContractType const-object (single source of
// truth shared with the union type and labels).
export const contractTypeField = z.enum([
  ContractType.FullTime,
  ContractType.PartTime,
  ContractType.Contract,
  ContractType.Intern,
]);

// Offboard form (EmployeeProfile). Termination reason category, derived from the
// TerminationType const-object; mirrors server/src/validation/employees.schema.ts.
export const terminationTypeField = z.enum([
  TerminationType.Resignation,
  TerminationType.Dismissal,
  TerminationType.EndOfContract,
  TerminationType.Retirement,
  TerminationType.Redundancy,
  TerminationType.Other,
]);

// Optional free-text note paired with the category, capped to match the server.
export const terminationReasonField = z
  .string()
  .trim()
  .max(500, 'Reason is too long');

// ── Leave Management (Phase 3) ────────────────────────────────────────────
// Fragments for the Leave Types config form, mirroring server/src/validation/
// leave-types.schema.ts. All string-based because the form uses native inputs;
// the view-model hook coerces them to the API shape on submit.

export const leaveTypeNameField = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(50, 'Name is too long');

// Default annual allowance as typed into a number input (a string here). Whole
// number of days, capped at a year.
export const defaultAllocationField = z
  .string()
  .trim()
  .refine((v) => /^\d+$/.test(v), 'Enter a whole number of days')
  .refine((v) => Number(v) <= 365, 'Too large');

// Optional calendar tint: empty = no color, otherwise a #rgb/#rrggbb hex value.
export const leaveColorField = z.union([
  z.literal(''),
  z
    .string()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Enter a valid hex color'),
]);

// Fragments for the Submit Leave form, mirroring server/src/validation/
// leaves.schema.ts. Dates come from <input type="date"> as 'YYYY-MM-DD'.

// A required leave date (start/end). Unlike hireDateField, empty is invalid —
// a request must have both dates.
export const leaveDateField = z
  .string()
  .min(1, 'Required')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date');

// Optional reason, capped to match the server (max 500).
export const leaveReasonField = z
  .string()
  .trim()
  .max(500, 'Reason is too long');

// Leave type selection — a runtime id, so just a non-empty string.
export const leaveTypeIdField = z.string().min(1, 'Select a leave type');

// Rejection reason on the Approval Queue (Step 4). Required when rejecting
// (approval note is optional and not collected by the UI), capped to match the
// server (max 500).
export const leaveDecisionNoteField = z
  .string()
  .trim()
  .min(1, 'A reason is required')
  .max(500, 'Reason is too long');

// ── AI Q&A Bot (Phase 5) ──────────────────────────────────────────────────
// Client-side guard for the policy-PDF upload, giving instant feedback before
// the file round-trips. Mirrors the server's multer fileFilter + size cap
// (server/src/middleware/policy-upload.ts). Keep POLICY_PDF_MAX_MB in sync with
// the server's POLICY_MAX_UPLOAD_MB.
export const POLICY_PDF_MAX_MB = 20;

export const policyPdfFile = z
  .instanceof(File, { message: 'Choose a PDF file' })
  .refine(
    (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    'Only PDF files are accepted',
  )
  .refine((f) => f.size > 0, 'The file is empty')
  .refine(
    (f) => f.size <= POLICY_PDF_MAX_MB * 1024 * 1024,
    `File exceeds the ${POLICY_PDF_MAX_MB} MB limit`,
  );
