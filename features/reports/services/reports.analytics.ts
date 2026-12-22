import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedTransaction } from "@/features/transaction/types/transaction.types";
import { SAMPLE_BANK_ACCOUNTS } from "@/features/recurring-expense/services/recurring-planner";
import type {
  AccountSlice,
  CategorySlice,
  MonthlyPoint,
  ReportAnalytics,
  ReportFilters,
  ReportPeriod,
} from "../types/reports.types";

function toIsoDate(year: number, monthIndex: number, day: number): Date {
  const safeDay = Math.min(day, new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate());
  return new Date(Date.UTC(year, monthIndex, safeDay));
}

function getMonthKey(dateInput: Date | string): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "unknown";
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function isWithinPeriod(
  dateInput: Date | string,
  period: ReportPeriod,
  referenceDate = new Date(),
): boolean {
  if (period === "all") return true;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();

  let startMonthOffset = 0;
  if (period === "last_3_months") startMonthOffset = -2;
  else if (period === "last_6_months") startMonthOffset = -5;

  const cutoff = new Date(Date.UTC(refYear, refMonth + startMonthOffset, 1));
  return d >= cutoff;
}

export function filterReportTransactions(
  transactions: SerializedTransaction[],
  filters: ReportFilters,
  referenceDate = new Date(),
): SerializedTransaction[] {
  return transactions.filter((txn) => {
    if (!isWithinPeriod(txn.date, filters.period, referenceDate)) {
      return false;
    }
    if (
      filters.bankAccountId !== "all" &&
      txn.bankAccountId !== filters.bankAccountId
    ) {
      return false;
    }
    if (filters.type !== "ALL" && txn.type !== filters.type) {
      return false;
    }
    const categoryName = txn.category?.name ?? "Uncategorized";
    if (filters.category !== "all" && categoryName !== filters.category) {
      return false;
    }
    return true;
  });
}

export function computeReportAnalytics(
  filteredTransactions: SerializedTransaction[],
  periodTransactions: SerializedTransaction[],
  bankAccounts: SerializedBankAccount[],
): ReportAnalytics {
  let totalExpense = 0;
  let totalIncome = 0;
  let expenseCount = 0;

  const byMonth = new Map<string, { income: number; expense: number }>();
  const byCategory = new Map<string, { amount: number; count: number }>();

  for (const txn of filteredTransactions) {
    const amt = Number(txn.amount) || 0;
    const monthKey = getMonthKey(txn.date);
    const monthEntry = byMonth.get(monthKey) ?? { income: 0, expense: 0 };

    if (txn.type === "INCOME") {
      totalIncome += amt;
      monthEntry.income += amt;
    } else {
      totalExpense += amt;
      expenseCount += 1;
      monthEntry.expense += amt;

      const catName = txn.category?.name ?? "Uncategorized";
      const catEntry = byCategory.get(catName) ?? { amount: 0, count: 0 };
      catEntry.amount += amt;
      catEntry.count += 1;
      byCategory.set(catName, catEntry);
    }

    byMonth.set(monthKey, monthEntry);
  }

  const monthlySeries: MonthlyPoint[] = Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, vals]) => ({
      monthKey,
      label: getMonthLabel(monthKey),
      income: vals.income,
      expense: vals.expense,
    }));

  const categoryBreakdown: CategorySlice[] = Array.from(byCategory.entries())
    .map(([name, val]) => ({
      name,
      amount: val.amount,
      count: val.count,
      pct: totalExpense > 0 ? (val.amount / totalExpense) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const byAccount = new Map<
    string,
    { label: string; last4: string; expense: number; income: number; count: number }
  >();

  for (const acc of bankAccounts) {
    byAccount.set(acc.id, {
      label: acc.nickname || acc.bankName,
      last4: acc.last4,
      expense: 0,
      income: 0,
      count: 0,
    });
  }

  let periodTotalExpense = 0;
  for (const txn of periodTransactions) {
    const amt = Number(txn.amount) || 0;
    const fallbackLabel =
      txn.bankAccount.nickname || txn.bankAccount.bankName || "Bank Account";
    const entry = byAccount.get(txn.bankAccountId) ?? {
      label: fallbackLabel,
      last4: txn.bankAccount.last4,
      expense: 0,
      income: 0,
      count: 0,
    };

    entry.count += 1;
    if (txn.type === "INCOME") {
      entry.income += amt;
    } else {
      entry.expense += amt;
      periodTotalExpense += amt;
    }
    byAccount.set(txn.bankAccountId, entry);
  }

  const accountBreakdown: AccountSlice[] = Array.from(byAccount.entries())
    .map(([id, entry]) => ({
      id,
      ...entry,
      pct: periodTotalExpense > 0 ? (entry.expense / periodTotalExpense) * 100 : 0,
    }))
    .sort((a, b) => b.expense - a.expense);

  const netCashFlow = totalIncome - totalExpense;
  const savingsRatePct =
    totalIncome > 0 ? Math.max(((totalIncome - totalExpense) / totalIncome) * 100, -100) : 0;

  return {
    totalExpense,
    totalIncome,
    netCashFlow,
    savingsRatePct,
    transactionCount: filteredTransactions.length,
    avgExpense: expenseCount > 0 ? totalExpense / expenseCount : 0,
    monthlySeries,
    categoryBreakdown,
    accountBreakdown,
  };
}

export function buildSampleReportTransactions(): SerializedTransaction[] {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();

  const hdfc = SAMPLE_BANK_ACCOUNTS[0];
  const sbi = SAMPLE_BANK_ACCOUNTS[1];
  const icici = SAMPLE_BANK_ACCOUNTS[2];

  const makeRow = (
    id: string,
    monthsAgo: number,
    day: number,
    title: string,
    amount: string,
    type: "INCOME" | "EXPENSE",
    account: SerializedBankAccount,
    categoryName: string,
    note: string | null = null,
  ): SerializedTransaction => {
    const dt = toIsoDate(y, m - monthsAgo, day);
    return {
      id,
      userId: "demo_user",
      bankAccountId: account.id,
      creditCardId: null,
      categoryId: `cat_${categoryName.toLowerCase().replace(/\s+/g, "_")}`,
      recurringExpenseId: null,
      title,
      amount,
      type,
      date: dt,
      note,
      source: "MANUAL",
      createdAt: dt,
      updatedAt: dt,
      bankAccount: {
        id: account.id,
        bankName: account.bankName,
        nickname: account.nickname,
        last4: account.last4,
        type: account.type,
      },
      creditCard: null,
      category: {
        id: `cat_${categoryName.toLowerCase().replace(/\s+/g, "_")}`,
        name: categoryName,
      },
      tags: [],
    };
  };

  return [
    // Current month
    makeRow("txn_1", 0, 1, "Monthly Salary", "75000.00", "INCOME", sbi, "Salary", "Primary payroll"),
    makeRow("txn_2", 0, 2, "House Rent", "18500.00", "EXPENSE", hdfc, "Housing", "Apartment rent"),
    makeRow("txn_3", 0, 5, "BigBasket Groceries", "3420.00", "EXPENSE", hdfc, "Groceries", "Weekly staples"),
    makeRow("txn_4", 0, 7, "BESCOM Electricity", "1850.00", "EXPENSE", sbi, "Utilities", "Monthly bill"),
    makeRow("txn_5", 0, 9, "Client Advisory Fee", "15000.00", "INCOME", icici, "Freelance", "Design review"),
    makeRow("txn_6", 0, 11, "Swiggy & Dining", "2180.00", "EXPENSE", icici, "Food & Dining", "Team lunch"),
    makeRow("txn_7", 0, 14, "Uber & Metro", "1240.00", "EXPENSE", hdfc, "Transport", "Commute"),
    makeRow("txn_8", 0, 16, "Apollo Pharmacy", "960.00", "EXPENSE", sbi, "Health", "Medical"),

    // 1 month ago
    makeRow("txn_9", 1, 1, "Monthly Salary", "75000.00", "INCOME", sbi, "Salary", "Primary payroll"),
    makeRow("txn_10", 1, 2, "House Rent", "18500.00", "EXPENSE", hdfc, "Housing", null),
    makeRow("txn_11", 1, 6, "Zepto & Blinkit", "4150.00", "EXPENSE", hdfc, "Groceries", null),
    makeRow("txn_12", 1, 12, "Flight Booking", "8900.00", "EXPENSE", icici, "Travel", "Bengaluru trip"),
    makeRow("txn_13", 1, 18, "Internet & Mobile", "1499.00", "EXPENSE", sbi, "Utilities", null),
    makeRow("txn_14", 1, 22, "Amazon Electronics", "4299.00", "EXPENSE", icici, "Shopping", "Accessories"),

    // 2 months ago
    makeRow("txn_15", 2, 1, "Monthly Salary", "72000.00", "INCOME", sbi, "Salary", null),
    makeRow("txn_16", 2, 2, "House Rent", "18500.00", "EXPENSE", hdfc, "Housing", null),
    makeRow("txn_17", 2, 10, "Supermarket Run", "3890.00", "EXPENSE", hdfc, "Groceries", null),
    makeRow("txn_18", 2, 15, "Weekend Dinner", "2750.00", "EXPENSE", icici, "Food & Dining", null),
    makeRow("txn_19", 2, 20, "Cult.fit Renewal", "2500.00", "EXPENSE", sbi, "Health", null),

    // 3 months ago
    makeRow("txn_20", 3, 1, "Monthly Salary", "72000.00", "INCOME", sbi, "Salary", null),
    makeRow("txn_21", 3, 2, "House Rent", "18500.00", "EXPENSE", hdfc, "Housing", null),
    makeRow("txn_22", 3, 8, "Home Appliances", "6400.00", "EXPENSE", icici, "Shopping", null),
    makeRow("txn_23", 3, 14, "Groceries & Dairy", "3100.00", "EXPENSE", hdfc, "Groceries", null),
  ];
}
