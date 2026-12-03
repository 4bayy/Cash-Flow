# Database Schema

## Repository-aware implementation status

This file describes the target PostgreSQL schema for coding agents. It is not a claim that the database is already implemented.

The repository is currently a Next.js 15 App Router prototype:

- `app/` contains pages and API route handlers under `app/api/v1/`.
- `components/` contains the UI.
- `lib/useExpenses.ts` stores expenses in `localStorage`; it has no database dependency yet.
- `lib/env.ts` validates `DATABASE_URL`, `AUTH_SECRET`, and other environment variables with Zod.
- `lib/api-client.ts` is a server-only HTTP client for an external API.
- `lib/csv-parser.ts` and `app/api/v1/upload/route.ts` contain CSV prototype code.
- `prisma.config.ts` configures Prisma skill synchronization.
- `@prisma/client`, `prisma`, Zod, `bcryptjs`, Papa Parse, and CSV tooling are installed, but no `prisma/schema.prisma` or migration directory exists.
- Auth is undecided and must not be selected during this data-model task.

Do not assume that the browser's `localStorage` model is the server data model. `lib/types.ts` must be replaced or extended when the API-backed feature is implemented.

## Target stack and placement

Use the stack and versions already declared in `package.json`:

- Next.js App Router and strict TypeScript
- PostgreSQL
- Prisma models compatible with the versions declared in `package.json`
- Zod request validation
- React 19 on the client
- TanStack Query only if the implementation introduces interactive server data; it is not currently installed
- `bcryptjs` if self-hosted authentication is later selected

Place database implementation according to `AGENTS.md`:

```text
prisma/schema.prisma
prisma/migrations/
prisma/seed.ts

lib/db.ts
lib/auth.ts
lib/env.ts

features/accounts/
features/categories/
features/transactions/
features/summary/
```

The existing flat structure can remain for the prototype. The database feature should only introduce the folders and files required for it; do not perform a broad folder migration.

The current API namespace is `app/api/v1/`. Reuse that namespace unless the API contract is deliberately changed.

## Core invariants

1. Use PostgreSQL and store all money as positive integers in INR paise.
2. Never use floats or Prisma `Decimal` for money.
3. Add `type` separately from `amount`: `INCOME` increases a balance and `EXPENSE` decreases it.
4. Never store a computed account balance.
5. Every user-owned Prisma read or mutation must include `userId`.
6. Never fetch, update, delete, or archive by `id` alone.
7. Accounts are archived with `archivedAt`; transactions are soft-deleted with `deletedAt`.
8. Category and transaction type must match.
9. System categories are shared with `userId: null`; custom categories are owned by one user.
10. Use `txnDate` for transaction-day and monthly queries, never `createdAt`.
11. Never accept or return full account/card numbers. Store only `last4`.
12. Do not return `passwordHash`.

## Entities

### User

Authentication provider selection is undecided, so the current Prisma model should remain provider-neutral unless a provider is explicitly chosen later.

| Field | Type | Rules |
|---|---|---|
| `id` | `String` | Primary key; use `cuid()` |
| `name` | `String` | Required |
| `email` | `String` | Unique |
| `passwordHash` | `String?` | Use only for a self-hosted auth provider; otherwise keep auth-provider fields in the provider's required model |
| `createdAt` | `DateTime` | Default `now()` |

Relations:

- One user has many accounts.
- One user has many categories.
- One user has many transactions.

Do not expose `passwordHash` through API responses or Prisma `select` results.

### Account

The account form and UI currently use demo fields such as `bankName`, `holderName`, `accountType`, `maskedNumber`, and `balance`. Those are prototype names, not the server schema. The implementation must map the UI into account fields and compute the balance.

| Field | Type | Rules |
|---|---|---|
| `id` | `String` | Primary key |
| `userId` | `String` | Required owner |
| `name` | `String` | Required; unique per user |
| `type` | `AccountType` | `SAVINGS`, `CURRENT`, `CREDIT_CARD`, or `CASH` |
| `last4` | `String?` | Optional masked suffix only |
| `openingBalance` | `Int` | Paise; default `0` |
| `creditLimit` | `Int?` | Paise; required for credit cards by validation |
| `dueDay` | `Int?` | Credit-card due day from `1` to `31` |
| `currency` | `String` | Default `INR` |
| `archivedAt` | `DateTime?` | Archive marker |
| `createdAt` | `DateTime` | Default `now()` |

For regular accounts:

```text
balance = openingBalance + active income - active expenses
```

For credit cards:

```text
balance = openingBalance + income - expense
outstanding = max(-balance, 0)
utilization = creditLimit == null ? null : outstanding / creditLimit
```

An account must be owned by the authenticated user and is archived rather than deleted.

### Category

| Field | Type | Rules |
|---|---|---|
| `id` | `String` | Primary key |
| `userId` | `String?` | `null` for a shared system category |
| `name` | `String` | Required |
| `type` | `TxnType` | `INCOME` or `EXPENSE` |
| `bucket` | `Bucket?` | Required for expenses; `null` for income |
| `archivedAt` | `DateTime?` | Optional archive marker |

System categories and the authenticated user's custom categories are the visible set. A category must match the transaction type.

### Transaction

| Field | Type | Rules |
|---|---|---|
| `id` | `String` | Primary key |
| `userId` | `String` | Required owner |
| `accountId` | `String` | Required owned account |
| `categoryId` | `String` | Required visible matching category |
| `type` | `TxnType` | `INCOME` or `EXPENSE` |
| `amount` | `Int` | Positive paise |
| `txnDate` | `DateTime @db.Date` | Transaction date only |
| `note` | `String?` | Maximum 200 characters |
| `source` | `TxnSource` | Default `MANUAL` |
| `importBatchId` | `String?` | Reserved for future statement imports |
| `dedupeHash` | `String?` | Reserved for future duplicate detection |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | Updated by Prisma |
| `deletedAt` | `DateTime?` | Soft-delete marker |

The target schema must support manual entry now and retain import fields for future CSV, PDF, and Gmail work without enabling that roadmap work.

## Enums

```prisma
enum AccountType {
  SAVINGS
  CURRENT
  CREDIT_CARD
  CASH
}

enum TxnType {
  INCOME
  EXPENSE
}

enum Bucket {
  NEEDS
  WANTS
  SAVINGS
}

enum TxnSource {
  MANUAL
  CSV
  PDF
  GMAIL
}
```

## Canonical Prisma models

Create these models in `prisma/schema.prisma` when implementing the corresponding database feature. Auth-provider-specific fields must be decided before the `User` model is finalized.

The schema file also requires a datasource and generator compatible with the installed Prisma packages:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String        @id @default(cuid())
  name         String
  email        String        @unique
  passwordHash String?
  createdAt    DateTime      @default(now())

  accounts     Account[]
  categories   Category[]
  transactions Transaction[]
}

model Account {
  id             String        @id @default(cuid())
  userId         String
  name           String
  type           AccountType
  last4          String?
  openingBalance Int           @default(0)
  creditLimit    Int?
  dueDay         Int?
  currency       String        @default("INR")
  archivedAt     DateTime?
  createdAt      DateTime      @default(now())

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@unique([userId, name])
  @@index([userId])
  @@index([userId, archivedAt])
}

model Category {
  id         String        @id @default(cuid())
  userId     String?
  name       String
  type       TxnType
  bucket     Bucket?
  archivedAt DateTime?

  user         User?         @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@index([userId, name, type])
  @@index([userId, type])
  @@index([userId, archivedAt])
}

model Transaction {
  id            String      @id @default(cuid())
  userId        String
  accountId     String
  categoryId    String
  type          TxnType
  amount        Int
  txnDate       DateTime    @db.Date
  note          String?
  source        TxnSource   @default(MANUAL)
  importBatchId String?
  dedupeHash    String?
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
  deletedAt     DateTime?

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  account  Account  @relation(fields: [accountId], references: [id])
  category Category @relation(fields: [categoryId], references: [id])

  @@index([userId, txnDate])
  @@index([accountId, txnDate])
  @@index([userId, categoryId])
  @@index([userId, deletedAt, txnDate])
  @@index([userId, dedupeHash])
}
```

Do not add `@@unique([userId, dedupeHash])` until nullable duplicate semantics are explicitly designed. Future import logic must also account for a dedupe hash that may be `null`.

## Default categories

Seed shared categories once, using `userId: null`. Make the seed idempotent.
Use a seed lookup or application-level uniqueness check; database-level uniqueness on `userId: null` cannot reliably prevent every future duplicate without provider-specific null handling.

| Bucket | Expense categories |
|---|---|
| `NEEDS` | Rent, Groceries, Utilities, Transport, Health, Insurance, EMI |
| `WANTS` | Food & Dining, Shopping, Entertainment, Subscriptions, Travel |
| `SAVINGS` | Investment, Emergency Fund |
| Income with no bucket | Salary, Freelance, Interest, Other Income |

Use the existing `data/categories.ts` names only as a prototype data source. The seed and server category model must use the canonical names and types above.

## Money parsing and validation

Use Zod in route handlers or feature schemas:

1. Validate `amount`, `txnDate`, `accountId`, `categoryId`, and `type`.
2. Accept user input as a string and convert it to integer paise with a string-based parser.
3. Reject zero and negative amounts.
4. Reject more than two decimal places or malformed decimal input.
5. Format paise only at the UI edge with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
6. Limit `note` to 200 characters.
7. Validate `dueDay` from `1` through `31`.
8. Reject full card/account numbers. `last4` must contain no more than 4 digits.

Do not parse money with `parseFloat`.

## Ownership and query rules

Resolve `userId` from the authenticated session only. It must never come from a request body or URL.

Use a Prisma pattern equivalent to:

```ts
await prisma.transaction.findFirst({
  where: { id, userId, deletedAt: null },
});
```

For mutations, use both ownership and primary-key filters:

- `updateMany({ where: { id, userId }, data })`
- Soft-delete with `updateMany({ where: { id, userId, deletedAt: null }, data: { deletedAt: new Date() } })`
- Undo with `updateMany({ where: { id, userId, deletedAt: { not: null } }, data: { deletedAt: null } })`
- Archive by updating `archivedAt` with `{ id, userId }`

Before creating or updating a transaction:

1. Verify `account.userId === userId`.
2. Verify the account is not archived.
3. Verify category visibility: shared or owned by `userId`.
4. Verify the category is not archived.
5. Verify `category.type === transaction.type`.
6. Create or update inside a Prisma transaction if account/category verification and the mutation must be atomic.

## API layout

Keep routes thin and validate every body or query value with Zod.

```text
GET, POST /api/v1/accounts
GET, POST /api/v1/categories
GET, POST /api/v1/transactions
GET, PATCH, DELETE /api/v1/transactions/:id
GET /api/v1/summary?month=YYYY-MM
```

For App Router route handlers, use `await params` for dynamic route parameters:

```ts
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // authenticate, validate, and query with id + userId
}
```

The existing account route at `app/api/v1/bankaccounts/route.ts` is a placeholder and is not a database implementation.

Route responses must:

- Use `401` for unauthenticated requests.
- Use `400` for Zod validation failure with `{ error, fields }`.
- Use `404` for missing or not-owned resources.
- Use `409` for controlled conflicts.
- Use `500` for unexpected errors without leaking details.
- Return only selected fields.
- Never expose secrets or `passwordHash`.

## Feature placement

Follow this server layout for database-backed work:

- `features/accounts/schemas.ts` — Zod input and money parsing
- `features/accounts/queries.ts` — owned account reads
- `features/accounts/actions.ts` — account mutations
- `features/transactions/schemas.ts` — Zod transaction input
- `features/transactions/queries.ts` — owned transaction reads
- `features/transactions/actions.ts` — create, update, soft delete
- `features/summary/queries.ts` — monthly and 50/30/20 aggregates

Reads can use `import "server-only"`. Route handlers should authenticate, validate, call a query or service, and return.

Do not turn components in `components/` into server data-fetching modules. Client components should call API routes only after the API exists.

## Required indexes

- `User.email`
- `Account: (userId)`
- `Account: (userId, archivedAt)`
- `Account: (userId, name)`
- `Category: (userId, type)`
- `Category: (userId, archivedAt)`
- `Category: (userId, name, type)`
- `Transaction: (userId, txnDate)`
- `Transaction: (accountId, txnDate)`
- `Transaction: (userId, categoryId)`
- `Transaction: (userId, deletedAt, txnDate)`
- `Transaction: (userId, dedupeHash)`

## Package implications

Relevant packages already installed:

- `@prisma/client` and `prisma` for PostgreSQL access and migrations
- Zod for API, environment, and parser validation
- `bcryptjs` for self-hosted password hashing
- `date-fns` for date range and month operations
- Papa Parse and `csv-parse` for the future or separate CSV feature
- React Hook Form and `@hookform/resolvers/zod` for UI form validation
- MUI and Lucide for the existing UI

Do not add TanStack Query or a different auth package unless requested.

## Migration procedure

Before creating the Prisma schema, confirm the auth provider because the user model can differ with provider adapters.

Once an auth decision exists:

```powershell
npx prisma migrate dev --name init_exp_trackr
npx prisma generate
```

Future schema changes must use a named Prisma migration. Never edit old migrations or change the database by hand.

## Implementation sequence

1. Decide auth provider.
2. Create `prisma/schema.prisma`, migration, and database client.
3. Add an idempotent seed for system categories.
4. Implement account create/list/archive and balance queries.
5. Implement categories and custom category creation.
6. Implement transaction create/list/update/soft-delete.
7. Replace `localStorage` expense CRUD with API-backed feature code.
8. Implement monthly summary and 50/30/20 aggregation.
9. Add tests for paise parsing, balances, Zod validation, and user ownership.

Do not implement statement import, Gmail, PDF, transfer, or multi-currency behavior before the manual-entry feature is complete.
