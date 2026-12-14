# AGENTS.md: Exp-Trackr

Rules for AI coding agents working in this repository. Read this fully before changing code.

## 1. Project

Exp-Trackr helps users track income, expenses, bank balances, and monthly budgets without maintaining spreadsheets.

Three ways to add transactions:

| # | Method | Status |
|---|--------|--------|
| 1 | Manual entry (income/expense, account, category, amount, date) | **Building now** |
| 2 | Bank statement import (CSV first, PDF next, preview, duplicate detection) | Next |
| 3 | Gmail integration (OAuth, HDFC emails and PDF attachments, preview) | Future |

**Work only on the current feature unless told otherwise.** Do not scaffold import or Gmail code ahead of time. The schema already has the fields they will need (`source`, `importBatchId`, `dedupeHash`).

Full requirements: `.context/1-project-overview.md`. The database contract is `.context/2-database-schema.md`.
 
## 2. Stack

- Next.js (App Router), TypeScript in strict mode
- PostgreSQL with Prisma
- Zod for all validation
- Tailwind CSS, Inter font, Lucide icons
- TanStack Query is not currently installed; do not add it unless requested
- Auth: **undecided** (Auth.js + Prisma, or Clerk). Do not pick one. See section 10.

Use the versions already in `package.json`. Do not upgrade or add dependencies without asking.

## 3. Folder structure

```
app/
├─ (auth)/               # login/register screens
├─ (dashboard)/          # dashboard screens
├─ api/v1/               # route handlers (thin)
├─ layout.tsx
└─ page.tsx
components/              # shared UI, no business logic, no data fetching
data/                    # prototype/static demo data
icons/
lib/
├─ env.ts
├─ error.ts
├─ api-client.ts
├─ csv-parser.ts
├─ types.ts
└─ useExpenses.ts        # current localStorage expense CRUD prototype
prisma.config.ts
prisma/                  # add schema and migrations only when database implementation starts
.context/                 # project and implementation context
```

- Route handlers and server actions are thin: authenticate, validate, call a query or service, return.
- Put reads in `features/<name>/queries.ts` with `import "server-only"`.
- Server Components read from the database directly. Do not make them fetch our own `/api/*`.
- The codebase currently uses root-relative imports with `@/*`; the `src/` directory does not exist.
- Existing prototype data in `lib/useExpenses.ts`, `lib/types.ts`, `data/`, and `components/` must be mapped carefully when database-backed APIs are introduced.
- Database feature code may be colocated under `features/<name>/` at the repository root.

## 4. Money rules (critical)

- Store money as **integers in paise**. Never use floats, `Decimal`, or `parseFloat` for money.
- `Transaction.amount` is always **positive**. Direction comes from `type` (`INCOME` or `EXPENSE`).
- Parse user input with string logic (`toPaise()` in `features/accounts/schemas.ts`). Format for display only at the UI edge.
- Currency is INR. Format with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
- **Balances are computed, never stored:** `openingBalance + SUM(income) − SUM(expense)`, excluding soft-deleted rows.
- A credit card is an `Account` with type `CREDIT_CARD`. Outstanding = −balance.

## 5. Data rules

- Every query on user data includes `userId` in the `where`. **Never fetch, update, or delete by `id` alone.** Use `findFirst` with `{ id, userId }`, or `updateMany`/`deleteMany` with both fields for ownership checks.
- Take `userId` from the session, never from the request body or URL.
- Transactions use **soft delete** (`deletedAt`). Always filter `deletedAt: null` in reads and balance sums.
- Accounts are archived (`archivedAt`), not deleted.
- A transaction's category must match its type (income categories for income, expense categories for expense). Expense categories carry a 50/30/20 bucket (`NEEDS`, `WANTS`, `SAVINGS`). Income categories have none.
- Dates: `txnDate` is a date-only column (the day it happened). `createdAt` is when the row was written. Do not mix them up.
- Schema changes go through a Prisma migration (`npx prisma migrate dev --name <change>`). Never edit the database by hand or edit old migrations.

## 6. API rules

- Validate every request body and query string with Zod. Return `400` with `{ error, fields }` on failure.
- Status codes: `401` unauthenticated, `404` not found or not owned by the user, `409` conflict (duplicates), `500` unexpected.
- Never leak internal errors, stack traces, or upstream details to the client. Log them server-side.
- Return only the fields the client needs. Never return `passwordHash`.
- Use `select` in Prisma queries instead of returning whole rows.
- In Next.js 15+, route `params` is a Promise: `const { id } = await params`.
- Client components call our own `/api/*` routes. They never call third-party APIs with secrets.

## 7. Security

- Secrets stay on the server. Only `NEXT_PUBLIC_*` variables may reach the browser. Validate env with Zod in `lib/env.ts`.
- **Never read, print, or commit `.env*` files.** Ask the user for missing non-sensitive config.
- Hash passwords with `bcryptjs` (cost 12) if using self-hosted auth. Never store plain text.
- **Never store full bank account or card numbers.** Store the last 4 digits only. Do not even accept the full number in a request.
- Check authentication inside every route handler and server action. Middleware is only a first gate.
- Do not log personal or financial data (amounts, account details, emails) in plain logs.
- Add rate limiting to signup, login, and any public endpoint before launch.

## 8. UI and design

- **Strict black and white.** Palette: `#111111` (primary and text), `#444444` and `#888888` (secondary text), `#E5E5E5` / `#EEEEEE` (borders), `#F5F5F5` (hover and subtle surfaces), white background. No accent colors, gradients, or colored shadows.
- Inter font only. Small, tight type (`text-xs` and `text-sm`).
- Inputs: `h-10 rounded-lg border border-[#E5E5E5] px-3 text-sm`, focus `border-[#111111]`.
- Buttons: `h-9 rounded-lg text-xs font-medium`. Primary is `bg-[#111111] text-white`. Secondary is bordered.
- Icons from Lucide only.
- Reuse existing components before creating new ones: `AddBankAccountForm`, `BucketToggle` (Need / Want / Save-invest selector).
- Forms: label every input (`htmlFor`), show a pending state on submit, show errors in a `role="alert"` element, disable inputs while submitting.
- Use native elements (radio, select, button) before custom ones, so keyboard and screen readers work.
- Show `BucketToggle` only for expenses.
- Support mobile widths first. The app also has a React Native client, so keep APIs usable by a non-browser client.

## 9. Code style

- TypeScript strict. No `any`, no `@ts-ignore` without a comment explaining why.
- Prefer Server Components. Add `"use client"` only when a component needs state, effects, or event handlers.
- Named exports for utilities. Default export only where Next.js requires it (pages, layouts) or the component already uses one.
- Keep files small and single-purpose. Co-locate feature code under `features/<name>/`.
- Comments explain why, not what.
- No dead code, no commented-out blocks, no unused imports.

## 10. Ask before you do this

Stop and ask the user before:

- Choosing or switching the auth provider (Auth.js vs Clerk is undecided).
- Running `npx clerk init` or any command that adds middleware or auth routes.
- Adding or upgrading a dependency.
- Changing the Prisma schema in a way that drops or renames data.
- Adding a `TRANSFER` transaction type (credit card payments and own-account transfers are an open decision; logging them as expenses double counts spending).
- Building anything from the future roadmap (statement import, Gmail).
- Deleting files or rewriting more than the task requires.

## 11. Testing and verification

Before saying a task is done:

1. `npm run lint`
2. `npx tsc --noEmit`
3. `npm test` only if a test script or test runner is added
4. Run the feature once in the dev server and confirm the behavior, not just that it compiles.

Write tests for: money parsing (`toPaise`), balance computation, Zod schemas, and the ownership checks on route handlers (a user must not be able to read or modify another user's data).

## 12. Definition of done (manual entry MVP)

- [ ] Create a bank account and a credit card.
- [ ] Default categories exist with buckets.
- [ ] Add, edit, and delete (with undo) income and expense transactions.
- [ ] Balances update correctly after each change.
- [ ] Invalid input is rejected with clear messages.
- [ ] Category/type mismatch is rejected.
- [ ] Transactions filter by month, account, and category.
- [ ] A user cannot see or change another user's data.
- [ ] Monthly summary shows income, expenses, and 50/30/20 totals.

## 13. Working style

- Make the smallest change that completes the task. Do not refactor unrelated code.
- Match the patterns already in the repo before introducing new ones.
- If a requirement is ambiguous, ask one specific question instead of guessing.
- When finishing, summarize what changed, which files were touched, and anything the user must do next (migrations, env vars).