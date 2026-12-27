import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedTransaction } from "@/features/transaction/types/transaction.types";
import type {
  AccountSlice,
  CategorySlice,
  MonthlyPoint,
  ReportAnalytics,
  ReportFilters,
  ReportPeriod,
} from "../types/reports.types";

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
