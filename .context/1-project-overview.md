# Exp-Trackr: Requirements

**Goal:** Help users track income, expenses, bank balances, and monthly budgets without manually maintaining spreadsheets.

**Current focus:** Feature 1, Manual Transaction Entry.

---

## 1. Product scope

Users can add transactions in three ways.

| # | Method | Priority | Status |
|---|--------|----------|--------|
| 1 | Manual transaction entry | MVP (must have) | **Building now** |
| 2 | Bank statement import | MVP (must have) | Next |
| 3 | Gmail integration | Future enhancement | Later |

### 1.1 Manual transaction entry (this document's focus)
- Add income and expenses.
- Select bank account.
- Select category.
- Enter amount and date.

### 1.2 Bank statement import (next)
- Upload CSV first, PDF statements after.
- Preview extracted transactions before importing.
- Detect duplicates before importing.

### 1.3 Gmail integration (future)
- Connect Gmail through OAuth.
- Fetch HDFC transaction emails and PDF attachments.
- Extract transactions.
- Preview before importing.

---

## 2. Feature 1 scope

### In scope
- Accounts: create and list bank accounts and credit cards, with computed balance.
- Categories: default categories tagged with a 50/30/20 bucket, plus custom categories.
- Transactions: create, list (by month, with filters), edit, delete (soft delete with undo).
- Monthly summary: income, expenses, and 50/30/20 totals.
- Auth: all data scoped to the logged-in user.

### Out of scope (for now)
- CSV/PDF import and duplicate detection (Feature 2).
- Gmail OAuth and email parsing (Feature 3).
- Transfers between own accounts and credit card payments (see Open decisions).
- Multi-currency conversion.

---

## 3. User stories

### Accounts
- **US-1:** As a user, I add a bank account (name, type, opening balance) so my balance starts from the right number.
  - *Done when:* the account appears in the account picker and its balance equals the opening balance.
- **US-2:** As a user, I add a credit card (with limit and due day) so card spending is tracked separately.
  - *Done when:* the card shows outstanding amount and utilization (outstanding / limit).

### Categories
- **US-3:** As a user, I get default categories on signup, each tagged Needs, Wants, or Savings, so the 50/30/20 split works from day one.
- **US-4:** As a user, I add a custom category with a type (income or expense) and a bucket.

### Transactions
- **US-5:** As a user, I add an expense with account, category, amount, date, and optional note.
  - *Done when:* it saves, the account balance drops by the amount, and the list updates without a reload.
- **US-6:** As a user, I add income the same way and the account balance rises.
- **US-7:** As a user, I see a clear validation error for an amount ≤ 0, a missing field, or a category that does not match the transaction type.
- **US-8:** As a user, I edit a transaction and the balance corrects itself.
- **US-9:** As a user, I delete a transaction (with undo) and the balance corrects itself.
- **US-10:** As a user, I list transactions by month and filter by account or category.

### Security
- **US-11:** As a user, I can never see or change another user's data.

---

## 4. Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | Each transaction has: type (income/expense), amount, date, account, category, optional note. |
| FR-2 | Amount is stored as a positive integer in minor units (paise). Direction comes from `type`. |
| FR-3 | Account balance is computed: `openingBalance + SUM(income) − SUM(expense)`, excluding soft-deleted rows. It is never stored. |
| FR-4 | Category must match the transaction type (income categories for income, expense categories for expense). |
| FR-5 | Transaction date defaults to today and can be backdated. |
| FR-6 | Deleting a transaction is a soft delete and can be undone. |
| FR-7 | Default categories are seeded once and visible to all users. Custom categories are private to the creating user. |
| FR-8 | Expense categories carry a bucket (Needs, Wants, Savings) used for the 50/30/20 report. Income categories have no bucket. |
| FR-9 | A credit card is an account of type `CREDIT_CARD`. Expenses increase outstanding; outstanding = −balance. |
| FR-10 | Transaction lists are paginated (cursor) and filterable by month, account, and category. |

### Validation rules (server-side, Zod)
- `amount`: positive, max 2 decimals, converted to paise.
- `txnDate`: valid date, not more than a few days in the future.
- `accountId`, `categoryId`: required, owned by (or visible to) the user.
- `note`: optional, max 200 characters.

---

## 5. Non-functional requirements

| Area | Requirement |
|------|-------------|
| Security | Every query includes `userId`. Never fetch by `id` alone. Passwords hashed (bcrypt). Secrets server-side only. |
| Validation | All input validated on the server, even if the client validates too. |
| Performance | Transaction list loads in under 1 second for 10,000 rows (indexed by user and date). |
| Data integrity | Money as integers, no floats. Balance computed, so it cannot drift. |
| Extensibility | Schema includes `source`, `importBatchId`, and `dedupeHash` now, so CSV and Gmail import need no migration of existing data. |
| UI | Strict black-and-white design (Inter, Tailwind, Lucide icons). |
| Reliability | Error boundaries, clean error responses, no upstream or internal details leaked to the browser. |

---


### Design decisions

| Decision | Reason |
|----------|--------|
| Integer paise, always positive | No float errors. `type` carries direction. |
| Balance computed, not stored | Cannot drift out of sync. |
| `txnDate` separate from `createdAt` | Users backdate entries. Reports group by `txnDate`. |
| Soft delete | Enables undo and prevents re-import of deleted rows. |
| `bucket` on Category | 50/30/20 report is a single join. |
| Credit card as an Account type | Reuses the same transaction flow. |

### Default categories (seed)

| Bucket | Categories |
|--------|------------|
| Needs | Rent, Groceries, Utilities, Transport, Health, Insurance, EMI |
| Wants | Food & Dining, Shopping, Entertainment, Subscriptions, Travel |
| Savings | Investment, Emergency Fund |
| Income (no bucket) | Salary, Freelance, Interest, Other Income |

---

## 7. API

All routes require an authenticated session and are scoped to the user.

| Method | Route | Purpose |
|--------|-------|---------|
| GET, POST | `/api/accounts` | List (with computed balance) and create accounts |
| GET, POST | `/api/categories` | List defaults plus custom, and create |
| GET | `/api/transactions?month=2026-11&accountId=&categoryId=&cursor=` | Paginated list |
| POST | `/api/transactions` | Create transaction |
| PATCH, DELETE | `/api/transactions/:id` | Edit, or soft delete |
| GET | `/api/summary?month=2026-11` | Income, expenses, 50/30/20 totals |

### Create transaction flow

```
Form (client) ──POST /api/transactions──▶ route handler
                                            1. auth(): get userId
                                            2. Zod: validate body
                                            3. verify account.userId == userId
                                            4. verify category is visible to user
                                               and category.type == body.type
                                            5. db.transaction.create(source: MANUAL)
                                          ◀── 201 { transaction }
Client: invalidate ["transactions"] and ["accounts"] → lists and balances refresh
```

---

## 8. Screens

1. **Accounts:** list and add account, with balance on each card (credit cards show limit, outstanding, utilization, due day).
2. **Add Transaction:** type toggle (Expense/Income), amount, account, category (filtered by type), date (default today), note.
3. **Transactions list:** month switcher, filters, edit and delete with undo.
4. **Monthly summary:** income, expenses, and 50/30/20 progress.

---

## 9. Build order

1. Prisma schema, migration, and seed script for default categories.
2. Auth, so `userId` is available.
3. Accounts API and screen.
4. Transactions POST, then GET.
5. Edit and delete.
6. Monthly summary (`groupBy` on bucket).

---

## 10. Acceptance checklist (Feature 1)

- [ ] User can create a bank account and a credit card.
- [ ] Default categories exist with buckets after signup.
- [ ] User can add an expense and an income entry.
- [ ] Balance updates correctly after add, edit, and delete.
- [ ] Invalid input is rejected with clear messages.
- [ ] Category/type mismatch is rejected.
- [ ] Transactions can be filtered by month, account, and category.
- [ ] A user cannot read or modify another user's accounts or transactions.
- [ ] Amounts are stored as integers with no rounding drift.

---

## 11. Open decisions

| Topic | Options | Suggestion |
|-------|---------|------------|
| Credit card payments and transfers between own accounts | Add a `TRANSFER` type with `toAccountId`, or have users skip them | Add `TRANSFER` after the MVP. Without it, logging a card payment as an expense double counts spending. |
| Auth provider | Self-hosted (Auth.js + Prisma) or Clerk | Decide before building the auth step. |
| Future-date limit | Block all future dates or allow a few days | Allow a few days. |