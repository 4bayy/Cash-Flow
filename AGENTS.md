# AGENTS.md: Exp-Trackr

Rules for AI coding agents working in this repository. Read this fully before changing code.

## 1. Project

Exp-Trackr helps users track income, expenses, bank balances, credit cards, and recurring bills without maintaining spreadsheets.

Three ways to add transactions:

| # | Method | Status |
|---|--------|--------|
| 1 | Manual entry (income/expense, account, category, tags, amount, date) | **Backend APIs implemented; UI integration in progress** |
| 2 | Bank statement import (CSV / PDF preview, duplicate detection) | Backlog / Do not modify unless asked |
| 3 | Gmail integration (OAuth, HDFC emails and PDF attachments) | Future |

**Work only on the current task unless told otherwise.** Do not modify `app/api/v1/statement-analysis/` or scaffold Gmail code unless explicitly requested.

Full requirements: `.context/1-project-overview.md`. Design reference: `.context/2-database-schema.md`.

## 2. Stack

- Next.js 15 (App Router), React 19, TypeScript in strict mode
- PostgreSQL with Prisma (`@prisma/client` + `@prisma/adapter-pg`, generated client in `src/generated/prisma`)
- Zod v4 for all validation
- Tailwind CSS v4, Lucide icons (`lucide-react`), MUI (`@mui/material`) where already used
- TanStack Query is not currently installed; do not add it unless requested
- Auth: **undecided** (Auth.js + Prisma, or Clerk). Do not pick one. See sections 5 and 10.

Use the versions already in `package.json`. Do not upgrade or add dependencies without asking.

## 3. Folder structure

```text
app/
├─ (auth)/               # login/register screens
├─ (dashboard)/          # dashboard screens (expenses, recurring-bills, settings)
├─ api/v1/               # thin HTTP route handlers
│  ├─ bankaccounts/      # bank account CRUD + default toggle
│  ├─ categories/        # category CRUD
│  ├─ credit-cards/      # credit card CRUD (archive on delete)
│  ├─ expense/           # manual-expense convenience alias -> transaction service
│  ├─ health/            # DB health check
│  ├─ recurring-expenses/# recurring expense CRUD + status toggle
│  ├─ tags/              # tag CRUD
│  ├─ transactions/      # transaction CRUD + filtering/pagination/sorting
│  └─ users/             # user CRUD
├─ layout.tsx
└─ page.tsx
components/              # shared UI, no direct DB access
data/                    # prototype/static demo data
docs/                    # API testing and developer docs
features/
├─ shared/               # API response helpers, auth/userId resolution, Zod primitives, errors
├─ user/                 # types/ + services/
├─ bank-account/         # types/ + services/
├─ category/             # types/ + services/
├─ transaction/          # types/ + services/
├─ recurring-expense/    # types/ + services/
├─ credit-card/          # types/ + services/
├─ tag/                  # types/ + services/
└─ accounts/             # legacy/compatibility helpers & unit tests
lib/
├─ auth.ts               # provider-neutral request userId resolver (fails closed outside dev)
├─ prisma.ts             # shared PrismaPg singleton
├─ env.ts
├─ error.ts
├─ format.ts
├─ types.ts
└─ useExpenses.ts        # current localStorage expense CRUD prototype
prisma/
├─ schema.prisma
└─ migrations/
.context/                # project and implementation context
```

- Route handlers are thin: resolve auth (`resolveRequestUserId`), validate input with Zod, call a service in `features/<feature>/services/`, and return `apiSuccess(...)` / `handleRouteError(...)`.
- Business logic and Prisma queries stay inside `features/<feature>/services/`. Do not duplicate database queries across routes.
- Use Prisma Client queries instead of raw SQL wherever possible.
- Server Components should read from services/Prisma directly rather than fetching our own `/api/*`.
- Imports use root-relative `@/*`. Generated Prisma client lives in `src/generated/prisma/`.

## 4. Money & date rules

- Monetary columns in `prisma/schema.prisma` (`BankAccount.openingBalance`, `CreditCard.creditLimit`, `CreditCard.outstanding`, `Transaction.amount`, `RecurringExpense.amount`) use `@db.Decimal(14, 2)`.
- Validate monetary inputs with string/numeric regex (`nonNegativeDecimalSchema` / `positiveDecimalSchema` in `features/shared/validation.ts`) supporting up to 12 integer digits and 2 decimal places. Never use `parseFloat` or floating-point arithmetic for stored amounts.
- Serialize `Decimal` values to strings at the API boundary (`.toString()`) and format for display only at the UI edge (`Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`).
- `Transaction.amount` is always **positive**. Direction comes from `Transaction.type` (`INCOME` or `EXPENSE`).
- Date-only fields (`Transaction.date`, `RecurringExpense.startMonth`, `CreditCardPayment.paidOn`) are `@db.Date`; validate as real calendar dates (`parseUtcDateOnly` / `parseUtcMonthStart`). Do not confuse `Transaction.date` with `createdAt`.

## 5. Data & ownership rules

- Every query and mutation on user-owned data must scope by `userId` (`findFirst` with `{ id, userId }`, `updateMany`/`deleteMany` with `{ id, userId }`). **Never fetch, update, or delete by `id` alone.**
- Resolve `userId` via `resolveRequestUserId` / `lib/auth.ts`:
  - Outside `NODE_ENV === "development"`, `lib/auth.ts` fails closed (`401 Unauthorized`) until Auth.js or Clerk is wired in.
  - In `development`, `userId` is read from `x-user-id` header, `?userId=` query param, or `body.userId` (rejecting mismatches with `403`). Once auth is chosen, remove the dev fallback in `lib/auth.ts` and `features/shared/http.ts`.
- `BankAccount` and `CreditCard` are archived (`archivedAt`), not hard-deleted, so ledger `Transaction` and `RecurringExpense` references remain intact.
- Only one active `BankAccount` per user may have `isDefault: true` (enforced inside `prisma.$transaction`).
- `Category` rows with `userId: null` are shared built-in categories: visible to all users in reads, but only user-owned categories (`userId === auth.userId`) may be updated or deleted.
- Schema changes must go through a named Prisma migration (`npx prisma migrate dev --name <change>`). Never edit the database by hand or edit old migrations.

## 6. API conventions

- Validate all route params, query strings, and JSON bodies with Zod.
- Response envelope (`features/shared/http.ts`):
  - Success: `{ success: true, message: "...", data?: ..., count?: ..., pagination?: ... }`
  - Error: `{ success: false, message: "...", errors?: ... }`
- Status codes:
  - `200` OK, `201` Created
  - `400` Validation / malformed JSON / invalid ID or date range
  - `401` Unauthenticated
  - `403` Authenticated user mismatch
  - `404` Not found or not owned by the caller
  - `409` Conflict (duplicate email, `(userId, ifsc, last4)`, category/tag/card name, or FK restriction)
  - `500` Unexpected internal error (logged server-side by code only; never leak stack traces or DB details)
- Never return `passwordHash` or `googleId`. Always use explicit `select` objects in Prisma queries.
- In Next.js 15+, route `params` is a Promise: `const { id } = await params;`.

## 7. Security

- Secrets stay on the server. Only `NEXT_PUBLIC_*` variables may reach the browser. Validate env in `lib/env.ts`.
- **Never read, print, or commit `.env*` files.** Ask the user for missing non-sensitive config.
- Hash passwords with `bcryptjs` (cost 12). Never store plain text.
- **Never store or accept full bank account or card numbers.** Accept and store `last4` (4 digits) only.
- Do not log personal or financial data (amounts, account details, emails, user IDs) in plain logs.
- Add rate limiting to signup, login, and public endpoints before production launch.

## 8. UI and design

- Keep a clean, modern, high-contrast light dashboard UI using Tailwind CSS, Lucide icons, and `tabular-nums` for INR currency and dates.
- Reuse existing components before creating new ones (`ExpenseToolbar`, `ExpenseDataTable`, `Summary`, `ExpenseForm`, `ExpenseUploadModal`).
- Forms: label every input (`htmlFor`), show pending/error states cleanly (`role="alert"`), and support keyboard/screen-reader accessibility.
- Support mobile widths first; keep APIs usable by non-browser / React Native clients.

## 9. Code style

- TypeScript strict. No `any`, no `@ts-ignore` without a comment explaining why.
- Prefer Server Components; add `"use client"` only when state, effects, or browser event handlers are required.
- Keep files small, typed, and single-purpose. Co-locate feature code under `features/<name>/`.
- Comments explain why, not what. No dead code or unused imports.

## 10. Ask before you do this

Stop and ask the user before:

- Choosing or switching the auth provider (Auth.js vs Clerk is undecided).
- Running `npx clerk init` or any command that adds middleware or auth routes.
- Adding or upgrading a dependency.
- Changing `prisma/schema.prisma` in a way that drops or renames data.
- Adding a `TRANSFER` transaction type.
- Building or modifying statement import / Gmail features when not requested.
- Deleting files or rewriting more than the task requires.

## 11. Testing and verification

Before saying a task is done:

1. Run TypeScript check (`npx tsc --noEmit` or `.\node_modules\.bin\tsc.cmd --noEmit`).
2. Run ESLint if configured.
3. Run unit tests (`features/accounts/accounts.test.ts` and `features/shared/backend-apis.test.ts` via `node --test`).
4. For endpoint changes, verify against the running dev server using [docs/api-testing.md](docs/api-testing.md).

## 12. Working style

- Make the smallest change that completes the task. Do not refactor unrelated code.
- Match the patterns already in the repo before introducing new ones.
- If a requirement is ambiguous, ask one specific question instead of guessing.
- When finishing, summarize what changed, which files were touched, verification results, and any next steps (migrations, env vars, auth wiring).
