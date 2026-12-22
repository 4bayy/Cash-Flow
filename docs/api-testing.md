# Exp-Trackr API Testing Guide

Base URL (local development): `http://localhost:3000/api/v1`

## Authentication (Development Mode)

Session auth (Auth.js vs Clerk) is not wired yet. Until it is configured:

- Outside `NODE_ENV=development`, protected endpoints fail closed with **HTTP `401`**.
- In `development` (`npm run dev`), pass the user ID using **one** of:
  - Header: `x-user-id: <USER_ID>` (recommended for all requests)
  - Query param: `?userId=<USER_ID>`
  - JSON body field: `"userId": "<USER_ID>"` (on `POST` / `PATCH`)
- Requests with missing credentials return **`401`**. Mismatched `x-user-id` and `body.userId` return **`403`**.

## Standard Response Envelope

Success:
```json
{
  "success": true,
  "message": "Resource fetched successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {}
}
```

---

## Quick End-to-End Test Flow (PowerShell)

Start the dev server first:

```powershell
npm run dev
```

Verify database connectivity:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/health" -Method GET
```

---

## 1. Users (`/api/v1/users`)

### Create User (`POST /api/v1/users`)

```powershell
$userRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/users" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"name":"Asha Rao","email":"asha@example.com","password":"Password123!"}'

$USER_ID = $userRes.data.id
$HEADERS = @{ "x-user-id" = $USER_ID }
```

- **201**: User created (`passwordHash` is omitted)
- **400**: Invalid email or password shorter than 8 characters
- **409**: Email already exists

### Get / Update / Delete Own Profile

- `GET /api/v1/users` or `GET /api/v1/users/$USER_ID`
- `PATCH /api/v1/users` or `PATCH /api/v1/users/$USER_ID`
- `DELETE /api/v1/users` or `DELETE /api/v1/users/$USER_ID`

```powershell
# Get profile
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/users/$USER_ID" -Headers $HEADERS -Method GET

# Update profile
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/users/$USER_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"name":"Asha R."}'
```

---

## 2. Bank Accounts (`/api/v1/bankaccounts`)

> Security rule: Never send a full bank account number — only `last4` (4 digits).

### Create Bank Account (`POST /api/v1/bankaccounts`)

```powershell
$accRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body '{"bankName":"HDFC Bank","holderName":"Asha Rao","type":"SAVINGS","last4":"4821","ifsc":"HDFC0001234","nickname":"Salary","openingBalance":"25000.50","isDefault":true}'

$ACCOUNT_ID = $accRes.data.id
```

- **201**: Created (`openingBalance` serialized as string)
- **400**: Invalid IFSC, non-4-digit `last4`, negative balance, or extra unknown fields
- **409**: Account with same `(userId, ifsc, last4)` already exists

### List / Get / Update / Set Default / Delete (Archive)

```powershell
# List all active accounts
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts" -Headers $HEADERS -Method GET

# Get by ID
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts/$ACCOUNT_ID" -Headers $HEADERS -Method GET

# Update nickname & openingBalance
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts/$ACCOUNT_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"nickname":"Primary Savings","openingBalance":"30000.00"}'

# Set as default (clears isDefault on user's other active accounts)
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts/$ACCOUNT_ID/default" `
  -Headers $HEADERS -Method PATCH

# Archive (soft-delete via archivedAt)
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/bankaccounts/$ACCOUNT_ID" `
  -Headers $HEADERS -Method DELETE
```

---

## 3. Credit Cards (`/api/v1/credit-cards`)

> Security rule: Send `last4` (4 digits) only. `dueDay` must be `1..31`.

```powershell
# Create
$cardRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/credit-cards" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body '{"name":"HDFC Millennia","last4":"9012","creditLimit":"150000","outstanding":"12450.50","dueDay":15}'

$CARD_ID = $cardRes.data.id

# List active cards
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/credit-cards" -Headers $HEADERS -Method GET

# Get by ID
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/credit-cards/$CARD_ID" -Headers $HEADERS -Method GET

# Update
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/credit-cards/$CARD_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"outstanding":"15000.00","dueDay":18}'

# Archive
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/credit-cards/$CARD_ID" -Headers $HEADERS -Method DELETE
```

---

## 4. Categories (`/api/v1/categories`)

- `GET /api/v1/categories` returns both user custom categories and built-in shared categories (`userId: null`).
- `PATCH` and `DELETE` only allow modifying categories owned by the authenticated user (`404` for built-in or foreign categories).

```powershell
# Create
$catRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/categories" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body '{"name":"Groceries"}'

$CATEGORY_ID = $catRes.data.id

# List all visible categories
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/categories" -Headers $HEADERS -Method GET

# Get by ID
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/categories/$CATEGORY_ID" -Headers $HEADERS -Method GET

# Update
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/categories/$CATEGORY_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"name":"Food & Groceries"}'

# Delete (sets categoryId = null on linked transactions)
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/categories/$CATEGORY_ID" -Headers $HEADERS -Method DELETE
```

---

## 5. Tags (`/api/v1/tags`)

```powershell
# Create
$tagRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/tags" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body '{"name":"Reimbursable"}'

$TAG_ID = $tagRes.data.id

# List
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/tags" -Headers $HEADERS -Method GET

# Update
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/tags/$TAG_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"name":"Work Expense"}'

# Delete (cascades TransactionTag rows)
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/tags/$TAG_ID" -Headers $HEADERS -Method DELETE
```

---

## 6. Transactions (`/api/v1/transactions` & `/api/v1/expense`)

- Supported fields: `title`, `amount` (> 0, up to 2 decimals), `type` (`INCOME` | `EXPENSE`), `date` (`YYYY-MM-DD`), `bankAccountId`, `creditCardId?`, `categoryId?`, `recurringExpenseId?`, `tags?` (`string[]`), `note?`, `source` (`MANUAL` | `UPLOAD` | `RECURRING`).
- `/api/v1/expense` and `/api/v1/expense/[id]` map to the same service scoped to `type: "EXPENSE"` and `source: "MANUAL"`.

### Create Transaction (`POST /api/v1/transactions`)

```powershell
$txnRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/transactions" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body "{`"title`":`"BigBasket Order`",`"amount`":`"1450.75`",`"type`":`"EXPENSE`",`"date`":`"2026-12-20`",`"bankAccountId`":`"$ACCOUNT_ID`",`"categoryId`":`"$CATEGORY_ID`",`"tags`":[`"$TAG_ID`"],`"note`":`"Weekly groceries`",`"source`":`"MANUAL`"}"

$TXN_ID = $txnRes.data.id
```

### Filter, Sort & Paginate (`GET /api/v1/transactions`)

Query parameters:
- `startDate=YYYY-MM-DD`, `endDate=YYYY-MM-DD` (returns `400` if `startDate > endDate`)
- `categoryId`, `type` (`INCOME` | `EXPENSE`), `bankAccountId`, `creditCardId`, `source` (`MANUAL` | `UPLOAD` | `RECURRING`), `search`
- `page` (default `1`), `limit` (default `20`, max `100`)
- `sortBy` (`date` | `amount` | `createdAt` | `title`, default `date`), `sortOrder` (`asc` | `desc`, default `desc`)

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/transactions?startDate=2026-12-01&endDate=2026-12-31&type=EXPENSE&sortBy=amount&sortOrder=desc&page=1&limit=10" `
  -Headers $HEADERS -Method GET
```

### Get / Update / Delete Transaction

```powershell
# Get by ID
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/transactions/$TXN_ID" -Headers $HEADERS -Method GET

# Update amount and replace tags
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/transactions/$TXN_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"amount":"1520.00","tags":[]}'

# Delete
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/transactions/$TXN_ID" -Headers $HEADERS -Method DELETE
```

---

## 7. Recurring Expenses (`/api/v1/recurring-expenses`)

- `bucket`: `NEED` | `WANT` | `SAVE`
- `paymentMethod`: `UPI` | `CASH` | `BANK` | `CREDIT_CARD`
- `dueDay`: `1..31`
- `startMonth`: `YYYY-MM` or `YYYY-MM-DD`

```powershell
# Create
$recRes = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses" `
  -Headers $HEADERS -Method POST -ContentType "application/json" `
  -Body "{`"name`":`"House Rent`",`"amount`":`"18500`",`"bucket`":`"NEED`",`"dueDay`":5,`"paymentMethod`":`"BANK`",`"bankAccountId`":`"$ACCOUNT_ID`",`"categoryId`":`"$CATEGORY_ID`",`"startMonth`":`"2026-12`"}"

$REC_ID = $recRes.data.id

# List (optionally filter ?isActive=true or ?isActive=false)
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses?isActive=true" -Headers $HEADERS -Method GET

# Get by ID
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses/$REC_ID" -Headers $HEADERS -Method GET

# Update details
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses/$REC_ID" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"amount":"19000"}'

# Toggle status
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses/$REC_ID/status" `
  -Headers $HEADERS -Method PATCH -ContentType "application/json" `
  -Body '{"isActive":false}'

# Delete
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/recurring-expenses/$REC_ID" -Headers $HEADERS -Method DELETE
```

---

## Cross-User Isolation Smoke Check

With a second user `$OTHER_USER_ID`, verify every resource owned by `$USER_ID` returns **`404`** (or **`401`** if no `x-user-id` header is sent):

```powershell
$OTHER_HEADERS = @{ "x-user-id" = $OTHER_USER_ID }

# Unauthenticated -> 401
curl.exe -i "http://localhost:3000/api/v1/transactions"

# Cross-user read -> 404
curl.exe -i -H "x-user-id: $OTHER_USER_ID" "http://localhost:3000/api/v1/bankaccounts/$ACCOUNT_ID"
curl.exe -i -H "x-user-id: $OTHER_USER_ID" "http://localhost:3000/api/v1/transactions/$TXN_ID"
```
