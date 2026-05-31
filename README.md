


# HR Management & Employee Portal

SME HR portal for 50–300 employees. Project directory is empty — no code written yet.

## Approved Feature Plan (Build Order)

### 1. Authentication · Priority 1
Pages: Login · Forgot Password · Reset Password · Force Change Password
- Email + password login, no SSO
- 3 roles: Admin (full access), Manager (team + approvals), Employee (self-service)
- HR Admin creates all accounts, no self-registration
- Welcome email with temp password on account creation
- Force password change on first login
- Self-service reset link valid 1 hour

### 2. Employee Records · Priority 2
Pages: Employee Directory · Employee Profile · Edit Profile
- Fields: name, email, phone, photo + job title, department, manager, hire date, contract type
- Employee edits own basic info; Admin controls job-related fields
- Searchable, filterable employee directory
- No file/document uploads in MVP

### 3. Leave Management · Priority 3
Pages: Submit Request · My Leave History · Approval Queue · Leave Balance · Team Calendar · Leave Types Config (Admin)
- Leave types: Annual + Sick (Admin can add more from config panel)
- Manager-only approval (single step)
- Balance tracked per employee per year, auto-deducted on approval
- Team calendar showing all absences, visible to all roles
- Status: Pending / Approved / Rejected

### 4. Email Notifications · Priority 4
Pages: No dedicated page — auto-triggered by system events
- Leave submitted → notifies manager
- Leave approved/rejected → notifies employee
- New account created → welcome email with credentials
- Pending approvals → reminder nudge to manager
- Minimal templates now; company branding to be applied later

### 5. AI Q&A Bot · Priority 5
Pages: Chat Interface (employee portal) · Policy Doc Upload (Admin only)
- Employees only
- Answers from uploaded HR policy PDFs
- Also answers personal queries (e.g. leave balance) from live DB
- No source citations in answers
- RAG pipeline: PDFs chunked, embedded, retrieved per question

### 6. AI Letter Drafting · Priority 6
Pages: Drafting Tool (all roles)
- Free-form keyword input describing the letter purpose (no fixed letter type dropdown)
- All roles can access (Employee, Manager, Admin)
- Refine output via chat before finalizing
- Send directly via email or download as PDF

## Key Decisions
- No org chart — manager shown as a field on the employee profile
- No document/file uploads in MVP
- No self-registration — Admin creates all accounts
- No SSO — email + password only
- No general HR knowledge fallback in AI bot — policy docs + live DB only
- Email branding: user will provide a sample later to apply to templates

## Approved Tech Stack (locked 2026-05-25)

TypeScript end-to-end. Monorepo (npm workspaces): `client` / `server` / `shared`.

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| UI | shadcn/ui + Tailwind CSS |
| Data fetching | TanStack Query |
| Forms / validation | React Hook Form + Zod (Zod shared with server) |
| Tables | TanStack Table |
| Calendar | react-big-calendar |
| HTTP client | Axios |
| Backend | Node.js + Express |
| ORM | Prisma |
| Database | PostgreSQL 16 + `pgvector` |
| Auth | **Better Auth** (Prisma adapter) — email/password, DB sessions, admin plugin for roles + admin-only creation, `mustChangePassword` field, 1-hour reset |
| Email | Resend + React Email |
| PDF export | @react-pdf/renderer |
| File upload / PDF text | Multer / pdf-parse |
| LLM | Claude (claude-sonnet-4-6) via `@anthropic-ai/sdk` |
| Embeddings | **Local `@xenova/transformers`** (free, no key) → pgvector |
| Vector store | pgvector |
| Dev tooling | tsx/nodemon, ESLint + Prettier, Vitest, Prisma Migrate, dotenv |

**Hosting:** build locally first (local Postgres+pgvector, Vite + Express, PDFs on disk, `.env` secrets); choose production host later. Free cloud path = Vercel/Cloudflare Pages + Render free + Neon/Supabase; or self-host via Docker; or Azure.

**Keys needed:** Anthropic (Claude) + Resend. No embeddings key (local). User prefers free/no-cost tools.

## Build Roadmap (approved 2026-05-25)

Build step by step. **STOP after each module for the user's review before starting the next.**

**Per-module workflow:** feature branch → build → local tests pass → push → GitHub Actions CI green → security checklist signed off → PR → user reviews/approves → merge → next module.

**Test stack:** Vitest (unit) · Supertest (API/integration) · Playwright (e2e) — tests at all three levels per module.

**CI (GitHub Actions, every push/PR):** install → ESLint (+ eslint-plugin-security) → tsc typecheck → unit + integration → Playwright e2e → npm audit → secret scan (gitleaks). Branch protection: all checks must pass to merge.

**Security gate per module:** OWASP-style checklist — authz/RBAC, Zod input validation, IDOR, secrets handling, rate limiting.

| Phase | Module | Key deliverable |
|---|---|---|
| 0 | Foundation & Guardrails | Monorepo, CI pipeline, husky hooks, Docker Postgres+pgvector, Prisma base schema |
| 1 | Authentication | Better Auth, login/reset, roles + RBAC, admin-creates-users, force-change, 1-hr reset |
| 2 | Employee Records | Directory, profiles, split edit rights |
| 3 | Leave Management | Requests, manager approval (transactional balance deduct), team calendar |
| 4 | Email Notifications | Resend + React Email templates, event triggers, reminder cron |
| 5 | AI Q&A Bot | RAG (local embeddings) + **user-scoped** DB chat (highest-risk security stage) |
| 6 | AI Letter Drafting | Draft → refine → PDF / email |
| 7 | Hardening & Release | Full audit, e2e suite, deploy |

**Phase 5 security note:** the bot's live DB query tool must be strictly scoped to the authenticated employee — never return another user's data.
