# Exp-Trackr

Exp-Trackr is a personal cash-flow and expense-tracking application. It brings
everyday spending, bank accounts, recurring commitments, credit cards, and
monthly reports into one place, with a 50/30/20 budget-planning workflow.

> **Implementation status:** This is an active prototype. The backend API and
> Prisma data model cover user, account, category, tag, transaction, credit-card,
> and recurring-expense operations. Several screens still use sample data or
> browser `localStorage` and are not yet fully connected to those APIs. See
> [Current features and limitations](#current-features-and-limitations).

## What the project does

- **Track expenses:** create, edit, delete, search, filter, summarize, and export
  expenses from the dashboard.
- **Plan recurring commitments:** organize monthly bills into Needs, Wants, and
  Savings buckets and compare them to the 50/30/20 targets.
- **Review cash flow:** explore income, spending, category, account, and
  month-by-month summaries.
- **Manage financial resources:** view bank accounts and credit cards, including
  balances, limits, and outstanding amounts.
- **Work with a versioned API:** use the `/api/v1` routes directly, independently
  of the current demo-oriented UI screens.

## User journey

1. **Open the dashboard (`/`).** Review spending totals, recent expenses, and
   trends. Add an expense with its title, amount, category, date, and optional
   note; search or filter the list; edit or remove an entry; export filtered
   results as CSV.
2. **Plan recurring expenses (`/recurring`).** Select a month, enter monthly
   income, add commitments, assign each to Needs (50%), Wants (30%), or Savings
   (20%), and mark items done for that month. The page also shows credit-card
   utilization and recurring card charges.
3. **Review reports (`/reports`).** Filter transaction analytics by period,
   account, type, or category, then export the filtered transactions.
4. **Review accounts (`/bank-accounts`).** See account summary cards and account
   details. The current screen is sample-data driven; the account CRUD API is
   available separately.
5. **Use the backend API.** Create a user and financial records through the
   documented `/api/v1` endpoints. The API testing guide includes a PowerShell
   walkthrough.

## Current features and limitations

| Area | Current behavior |
|---|---|
| Dashboard (`/`) | Expense data and CRUD are stored in browser `localStorage`. The dashboard includes search, category/date filters, CSV export, summary cards, and charts. |
| Basic expenses (`/expenses`) | A simpler localStorage-backed add/edit/delete screen is also present. |
| Recurring planner (`/recurring`) | Includes the 50/30/20 planner, recurring list, completion toggles, and credit-card panel. Demo data and planner state are stored in localStorage. When a development user ID is configured, the page also attempts to load and mutate recurring-expense, bank-account, and credit-card API data. |
| Reports (`/reports`) | Shows sample analytics by default and attempts to hydrate bank accounts and transactions from the API for a configured development user. |
| Bank accounts (`/bank-accounts`) | The current screen uses static sample data. Bank-account CRUD endpoints are implemented separately. |
| Settings (`/settings`) | Placeholder screen; preferences are not implemented. |
| Authentication | The provider decision (Auth.js or Clerk) is still open. Protected APIs fail closed outside development until session authentication is connected. |
| Statement analysis | An API prototype exists, but statement importing is not part of the current user flow. |
| Gmail integration | Not implemented; future work. |

The localStorage-based dashboard and the database-backed APIs are separate data
paths today. Creating an expense on the dashboard does not automatically create
a database transaction.

## Application architecture

```text
Browser
  ├─ App Router pages and React components
  ├─ Demo/localStorage flows for screens still under UI integration
  └─ /api/v1 requests
       └─ Route handler: auth boundary + Zod validation + response envelope
            └─ Feature service: ownership checks + business rules
                 └─ Prisma Client + PostgreSQL
```

### Main layers

- **`app/` — Next.js App Router.** `app/layout.tsx` installs global styles and
  the dashboard shell. `app/page.tsx` is the primary spending dashboard.
  Additional pages live under `app/(dashboard)/`.
- **`components/` — UI.** Shared shell, forms, data tables, summaries, recurring
  planner panels, account cards, and report visualizations. Components do not
  query Prisma directly.
- **`app/api/v1/` — HTTP boundary.** Route handlers resolve the caller, validate
  input, call feature services, and return a consistent JSON response.
- **`features/` — domain logic.** Each feature groups its types/schemas and
  service operations. Prisma queries and ownership rules belong in these
  services rather than being duplicated in route handlers.
- **`features/shared/` — shared API behavior.** Response helpers, request
  authentication resolution, validation primitives, and error mapping.
- **`lib/` — application infrastructure.** Includes the Prisma singleton,
  development auth resolver, localStorage expense hook, date and currency
  helpers, and API utilities.
- **`prisma/` — database model and migrations.** The PostgreSQL schema defines
  users, budget settings, bank accounts, credit cards, transactions, recurring
  expenses, categories, tags, statements, and recurring-expense logs.
- **`src/generated/prisma/` — generated Prisma Client.** Regenerate after schema
  or migration changes.
- **`docs/api-testing.md` — API reference by example.** Includes authentication
  behavior, request examples, and a cross-user isolation smoke check.

### Backend request flow

For a protected API request, the route resolves the caller's `userId`, parses
and validates input with Zod, then delegates to a feature service. Services
scope user-owned reads and mutations to that user, use Prisma, and serialize
money values as strings at the API boundary. Route handlers return the shared
success/error envelope and avoid exposing internal database errors.

## Pages and routes

### User-facing pages

| Path | Purpose |
|---|---|
| `/` | Main spending dashboard |
| `/expenses` | Basic expense CRUD screen |
| `/bank-accounts` | Bank-account overview |
| `/recurring` | Monthly commitments and credit-card planner |
| `/reports` | Spending and cash-flow analytics |
| `/settings` | Placeholder for future preferences |

### API overview

All application APIs use the `/api/v1` prefix.

| Resource | Routes | Operations |
|---|---|---|
| Users | `/users`, `/users/:id` | Create, read, update, and delete user profiles |
| Bank accounts | `/bankaccounts`, `/bankaccounts/:id`, `/bankaccounts/:id/default` | List/create, read/update/archive, and set the default account |
| Credit cards | `/credit-cards`, `/credit-cards/:id` | List/create, read/update/archive |
| Categories | `/categories`, `/categories/:id` | List/create, read/update/delete |
| Tags | `/tags`, `/tags/:id` | List/create, read/update/delete |
| Transactions | `/transactions`, `/transactions/:id` | Filtered/paginated list, create, read, update, and delete |
| Expense alias | `/expense`, `/expense/:id` | Expense-only convenience routes using the transaction service |
| Recurring expenses | `/recurring-expenses`, `/recurring-expenses/:id`, `/recurring-expenses/:id/status` | List/create, read/update/delete, and toggle active status |
| Health | `/health`, `/gemini-health` | Database and Gemini integration health checks |
| Statement analysis | `/statement-analysis` | Experimental statement-analysis endpoint; not the statement-import workflow |

For exact request shapes, validation rules, and status codes, see
[the API testing guide](./docs/api-testing.md).

## Data model and important rules

- **Ownership:** every user-owned record is scoped by `userId`. A user must not
  read or change another user's records.
- **Money:** PostgreSQL monetary fields use `Decimal(14, 2)`. Transaction
  amounts are positive; `INCOME` or `EXPENSE` determines their direction.
  APIs serialize decimal values as strings to avoid transport precision loss.
- **Dates:** transaction dates, recurring start months, and payment dates are
  date-only values. They are separate from record creation timestamps.
- **Accounts and cards:** bank accounts and credit cards are archived rather
  than hard-deleted so existing ledger references remain intact.
- **Recurring plan:** each recurring commitment stores its 50/30/20 bucket,
  amount, due day, payment method, and optional account/card references.
- **Categories:** category records can be user-owned or shared. The current
  Prisma category model stores a name and optional owner; the recurring planner
  assigns its budget bucket directly to each commitment.

## Authentication and development API access

Auth.js and Clerk have not been selected or wired in. In development, protected
API requests can identify a test user with the `x-user-id` header (recommended),
the `userId` query parameter, or a `userId` in a JSON body where supported.
Some demo screens also look for `exp_trackr_user_id` in localStorage before
loading API data.

This is a **development-only** mechanism, not production authentication.
Outside `NODE_ENV=development`, protected routes return `401` until a real
session provider is integrated. Do not deploy the development identity
mechanism as authentication.

## Tech stack

- Next.js 15 App Router, React 19, and strict TypeScript
- Tailwind CSS v4, Lucide icons, and selected MUI components
- PostgreSQL with Prisma ORM 7 and the `@prisma/adapter-pg` driver adapter
- Zod v4 for request and form validation
- Recharts for data visualizations
- Browser localStorage for screens still in prototype mode

## Local development

### Prerequisites

- Node.js and npm
- PostgreSQL for database-backed APIs
- A configured local environment with `DATABASE_URL` for runtime database
  access and `DIRECT_URL` for Prisma CLI operations

`lib/env.ts` also declares `AUTH_SECRET`, `EXTERNAL_API_URL`,
`EXTERNAL_API_KEY`, and `NEXT_PUBLIC_APP_URL` for application configuration.
Keep all environment values private and out of version control.

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The project uses `prisma7.config.ts` for Prisma CLI configuration:

```bash
npx prisma migrate dev --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

Use the migrations in `prisma/migrations/`; do not edit the database manually
or rewrite existing migrations. For endpoint verification, start the app and
follow [docs/api-testing.md](./docs/api-testing.md).

## Useful commands

```bash
npm run dev          # Start the Next.js development server
npm run build        # Build the production application
npm start            # Start the production server after building
npx tsc --noEmit     # Run the TypeScript check
```

There is currently no `test` or `lint` script in `package.json`. Test files and
API testing instructions live in `features/` and `docs/api-testing.md`.

## Project map

```text
app/
  (auth)/                 # Auth-related route group; provider integration pending
  (dashboard)/            # Expenses, accounts, recurring, reports, settings
  api/v1/                 # Versioned HTTP route handlers
  layout.tsx              # Root layout and AppShell
  page.tsx                # Main spending dashboard
components/
  bank/                   # Bank-account UI
  recurring/              # Budget planner and credit-card UI
  reports/                # Reports UI
  ui/                     # Shared dashboard controls and data table
data/                     # Static demo data
docs/                     # API testing and developer documentation
features/                 # Domain types, schemas, and service logic
lib/                      # Prisma, auth, localStorage, formatting, helpers
prisma/
  schema.prisma           # PostgreSQL data model
  migrations/             # Versioned database migrations
src/generated/prisma/     # Generated Prisma Client
```

## Roadmap

1. Complete wiring of dashboard and account screens to the existing APIs.
2. Choose and integrate a production authentication provider.
3. Persist recurring-planner completion state and finish API-backed planner
   settings.
4. Build bank-statement upload, preview, and duplicate-detection flows.
5. Consider Gmail transaction ingestion after the import workflow is ready.

Statement import and Gmail integration are roadmap items; do not treat their
presence in the schema or experimental endpoints as complete product features.
