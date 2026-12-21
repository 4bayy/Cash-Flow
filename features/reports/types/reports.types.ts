export type ReportPeriod = "this_month" | "last_3_months" | "last_6_months" | "all";
export type ReportTypeFilter = "ALL" | "EXPENSE" | "INCOME";

export interface ReportFilters {
  bankAccountId: string;
  period: ReportPeriod;
  type: ReportTypeFilter;
  category: string;
}

export interface MonthlyPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
}

export interface CategorySlice {
  name: string;
  amount: number;
  count: number;
  pct: number;
}

export interface AccountSlice {
  id: string;
  label: string;
  last4: string;
  expense: number;
  income: number;
  count: number;
  pct: number;
}

export interface ReportAnalytics {
  totalExpense: number;
  totalIncome: number;
  netCashFlow: number;
  savingsRatePct: number;
  transactionCount: number;
  avgExpense: number;
  monthlySeries: MonthlyPoint[];
  categoryBreakdown: CategorySlice[];
  accountBreakdown: AccountSlice[];
}
