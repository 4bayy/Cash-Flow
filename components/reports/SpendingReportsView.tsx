"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronDown,
  Download,
  Landmark,
  PieChart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedTransaction } from "@/features/transaction/types/transaction.types";
import { SAMPLE_BANK_ACCOUNTS } from "@/features/recurring-expense/services/recurring-planner";
import {
  buildSampleReportTransactions,
  computeReportAnalytics,
  filterReportTransactions,
} from "@/features/reports/services/reports.analytics";
import type {
  ReportPeriod,
  ReportTypeFilter,
} from "@/features/reports/types/reports.types";

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function formatINRFull(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDateDisplay(input: Date | string): string {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return String(input);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const PERIOD_OPTIONS: { value: ReportPeriod; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "last_3_months", label: "Last 3 Months" },
  { value: "last_6_months", label: "Last 6 Months" },
  { value: "all", label: "All Time" },
];

export default function SpendingReportsView() {
  const [bankAccounts, setBankAccounts] =
    useState<SerializedBankAccount[]>(SAMPLE_BANK_ACCOUNTS);
  const [transactions, setTransactions] = useState<SerializedTransaction[]>(() =>
    buildSampleReportTransactions(),
  );

  const [bankAccountId, setBankAccountId] = useState("all");
  const [period, setPeriod] = useState<ReportPeriod>("last_6_months");
  const [typeFilter, setTypeFilter] = useState<ReportTypeFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  useEffect(() => {
    const devUserId =
      typeof window !== "undefined"
        ? localStorage.getItem("exp_trackr_user_id")
        : null;
    if (!devUserId) return;

    const headers = { "x-user-id": devUserId };
    Promise.all([
      fetch("/api/v1/bankaccounts", { headers }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch("/api/v1/transactions?limit=100", { headers }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([bankJson, txnJson]) => {
        if (bankJson?.success && Array.isArray(bankJson.data) && bankJson.data.length > 0) {
          setBankAccounts(bankJson.data);
        }
        if (txnJson?.success && Array.isArray(txnJson.data) && txnJson.data.length > 0) {
          setTransactions(txnJson.data);
        }
      })
      .catch(() => {
        // Keep sample dataset if backend DB is unreachable.
      });
  }, []);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const txn of transactions) {
      set.add(txn.category?.name ?? "Uncategorized");
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions]);

  const periodTransactions = useMemo(
    () =>
      filterReportTransactions(transactions, {
        bankAccountId: "all",
        period,
        type: typeFilter,
        category: categoryFilter,
      }),
    [transactions, period, typeFilter, categoryFilter],
  );

  const filteredTransactions = useMemo(
    () =>
      filterReportTransactions(transactions, {
        bankAccountId,
        period,
        type: typeFilter,
        category: categoryFilter,
      }),
    [transactions, bankAccountId, period, typeFilter, categoryFilter],
  );

  const analytics = useMemo(
    () =>
      computeReportAnalytics(
        filteredTransactions,
        periodTransactions,
        bankAccounts,
      ),
    [filteredTransactions, periodTransactions, bankAccounts],
  );

  const selectedAccount = bankAccounts.find((b) => b.id === bankAccountId);
  const maxMonthlyVal = Math.max(
    ...analytics.monthlySeries.flatMap((m) => [m.income, m.expense]),
    1,
  );

  const hasActiveFilters =
    bankAccountId !== "all" ||
    period !== "last_6_months" ||
    typeFilter !== "ALL" ||
    categoryFilter !== "all";

  const handleReset = () => {
    setBankAccountId("all");
    setPeriod("last_6_months");
    setTypeFilter("ALL");
    setCategoryFilter("all");
  };

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) return;
    const header = [
      "Date",
      "Title",
      "Type",
      "Amount (INR)",
      "Bank Account",
      "Last 4",
      "Category",
      "Note",
    ];
    const rows = filteredTransactions.map((t) => [
      new Date(t.date).toISOString().slice(0, 10),
      t.title,
      t.type,
      t.amount,
      t.bankAccount.nickname || t.bankAccount.bankName,
      t.bankAccount.last4,
      t.category?.name ?? "Uncategorized",
      t.note ?? "",
    ]);

    const csv = [header, ...rows]
      .map((r) => r.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spending-report-${bankAccountId}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#FAFAFA] p-5 md:p-7">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Spending Reports
            </h1>
            <p className="mt-1 text-xs text-[#666666] sm:text-sm">
              {selectedAccount
                ? `Analytics filtered to ${selectedAccount.nickname || selectedAccount.bankName} (•••• ${selectedAccount.last4}).`
                : "Analyze spending trends, cash flow, and category breakdowns across all bank accounts."}
            </p>
          </div>

          <button
            type="button"
            disabled={filteredTransactions.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-medium text-[#111111] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Report CSV
          </button>
        </header>

        {/* Filter Bar */}
        <section
          aria-label="Report filters"
          className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#E5E5E5] bg-white p-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_0.9fr_1fr_auto]"
        >
          {/* Bank Account Filter */}
          <div className="relative">
            <Landmark
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by bank account"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-8 text-xs font-medium text-[#111111] outline-none focus:border-[#111111] sm:text-sm"
            >
              <option value="all">All Bank Accounts</option>
              {bankAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.nickname || acc.bankName} (•••• {acc.last4})
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
              aria-hidden="true"
            />
          </div>

          {/* Period Filter */}
          <div className="relative">
            <Calendar
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as ReportPeriod)}
              className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-8 text-xs font-medium text-[#111111] outline-none focus:border-[#111111] sm:text-sm"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
              aria-hidden="true"
            />
          </div>

          {/* Transaction Type */}
          <div className="relative">
            <select
              aria-label="Filter by transaction type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as ReportTypeFilter)
              }
              className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white pl-3 pr-8 text-xs font-medium text-[#111111] outline-none focus:border-[#111111] sm:text-sm"
            >
              <option value="ALL">Income & Expenses</option>
              <option value="EXPENSE">Expenses Only</option>
              <option value="INCOME">Income Only</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
              aria-hidden="true"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white pl-3 pr-8 text-xs font-medium text-[#111111] outline-none focus:border-[#111111] sm:text-sm"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
              aria-hidden="true"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="h-10 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-xs font-medium text-[#444444] transition hover:bg-[#EEEEEE] hover:text-[#111111]"
            >
              Reset
            </button>
          )}
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>Total Spending</span>
              <ArrowUpRight className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#111111] tabular-nums">
              {formatINR(analytics.totalExpense)}
            </div>
            <div className="mt-1 text-xs text-[#777777] tabular-nums">
              {analytics.transactionCount} matching entries
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>Total Inflow</span>
              <ArrowDownRight className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#111111] tabular-nums">
              {formatINR(analytics.totalIncome)}
            </div>
            <div className="mt-1 text-xs text-[#777777]">
              Credits in selected view
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>Net Cash Flow</span>
              <Wallet className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            </div>
            <div
              className={`mt-2 text-2xl font-bold tabular-nums ${
                analytics.netCashFlow < 0 ? "text-rose-600" : "text-[#111111]"
              }`}
            >
              {analytics.netCashFlow >= 0 ? "+" : ""}
              {formatINR(analytics.netCashFlow)}
            </div>
            <div className="mt-1 text-xs text-[#777777] tabular-nums">
              {analytics.totalIncome > 0
                ? `${analytics.savingsRatePct.toFixed(1)}% retention rate`
                : "No income in selection"}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>Avg / Outflow</span>
              <TrendingUp className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#111111] tabular-nums">
              {formatINR(analytics.avgExpense)}
            </div>
            <div className="mt-1 text-xs text-[#777777]">
              Per debit transaction
            </div>
          </div>
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr]">
          {/* Monthly Income vs Spending */}
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#111111]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#111111]">
                  Monthly Income vs Spending
                </h2>
              </div>

              <div className="flex items-center gap-4 text-xs text-[#555555]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#D4D4D4]" />
                  Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#111111]" />
                  Spending
                </span>
              </div>
            </div>

            {analytics.monthlySeries.length === 0 ? (
              <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-[#E5E5E5] text-xs text-[#777777]">
                No transactions match the selected filters.
              </div>
            ) : (
              <div className="mt-6">
                <div className="flex h-48 items-end gap-4 border-b border-[#EEEEEE] px-2 pb-2">
                  {analytics.monthlySeries.map((pt) => {
                    const incomePct = Math.round(
                      (pt.income / maxMonthlyVal) * 100,
                    );
                    const expensePct = Math.round(
                      (pt.expense / maxMonthlyVal) * 100,
                    );
                    const active = hoveredMonth === pt.monthKey;

                    return (
                      <div
                        key={pt.monthKey}
                        onMouseEnter={() => setHoveredMonth(pt.monthKey)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        className="group relative flex flex-1 flex-col items-center gap-2"
                      >
                        {active && (
                          <div className="absolute -top-9 z-10 whitespace-nowrap rounded-lg bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-white shadow-md tabular-nums">
                            In {formatINR(pt.income)} · Out{" "}
                            {formatINR(pt.expense)}
                          </div>
                        )}
                        <div className="flex h-36 w-full max-w-[64px] items-end justify-center gap-1.5">
                          <div
                            title={`Income: ${formatINR(pt.income)}`}
                            className="w-1/2 rounded-t-md bg-[#D4D4D4] transition-all duration-300"
                            style={{
                              height: `${pt.income > 0 ? Math.max(incomePct, 4) : 0}%`,
                            }}
                          />
                          <div
                            title={`Spending: ${formatINR(pt.expense)}`}
                            className="w-1/2 rounded-t-md bg-[#111111] transition-all duration-300"
                            style={{
                              height: `${pt.expense > 0 ? Math.max(expensePct, 4) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#666666] tabular-nums">
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Spending by Bank Account (Interactive Click-to-Filter!) */}
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#111111]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#111111]">
                  Spending by Bank Account
                </h2>
              </div>
              <span className="text-[11px] text-[#777777]">Click to filter</span>
            </div>

            <div className="mt-4 space-y-3">
              {analytics.accountBreakdown.map((acc) => {
                const selected = bankAccountId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() =>
                      setBankAccountId(selected ? "all" : acc.id)
                    }
                    className={`block w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#EEEEEE] bg-[#FAFAFA] text-[#111111] hover:border-[#CCCCCC]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {acc.label}{" "}
                        <span
                          className={`font-normal tabular-nums ${
                            selected ? "text-[#A3A3A3]" : "text-[#777777]"
                          }`}
                        >
                          •••• {acc.last4}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums">
                        {formatINR(acc.expense)}
                      </span>
                    </div>

                    <div
                      className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
                        selected ? "bg-white/20" : "bg-[#E5E5E5]"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          selected ? "bg-white" : "bg-[#111111]"
                        }`}
                        style={{
                          width: `${acc.expense > 0 ? Math.max(acc.pct, 4) : 0}%`,
                        }}
                      />
                    </div>

                    <div
                      className={`mt-1.5 flex items-center justify-between text-[11px] tabular-nums ${
                        selected ? "text-[#CCCCCC]" : "text-[#666666]"
                      }`}
                    >
                      <span>{acc.count} transactions</span>
                      <span>{acc.pct.toFixed(1)}% of period spend</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Row: Category Breakdown + Filtered Transactions */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.45fr]">
          {/* Category Breakdown */}
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
            <div className="flex items-center gap-2">
              <PieChart className="h-4 w-4 text-[#111111]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#111111]">
                Category Breakdown
              </h2>
            </div>

            {analytics.categoryBreakdown.length === 0 ? (
              <p className="mt-6 text-xs text-[#777777]">
                No expense categories in the current filter selection.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {analytics.categoryBreakdown.map((cat) => (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#111111]">
                        {cat.name}{" "}
                        <span className="text-[#777777]">({cat.count})</span>
                      </span>
                      <span className="font-semibold text-[#111111] tabular-nums">
                        {formatINR(cat.amount)}{" "}
                        <span className="font-normal text-[#777777]">
                          · {cat.pct.toFixed(0)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEEEEE]">
                      <div
                        className="h-full rounded-full bg-[#111111]"
                        style={{ width: `${Math.max(cat.pct, 4)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Matching Transactions */}
          <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
            <div className="flex items-center justify-between border-b border-[#EEEEEE] px-5 py-4">
              <h2 className="text-sm font-semibold text-[#111111]">
                Filtered Transactions
              </h2>
              <span className="text-xs text-[#666666] tabular-nums">
                {filteredTransactions.length} records
              </span>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-[#777777]">
                No matching transactions for the selected bank account and filters.
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0 bg-[#FAFAFA]">
                    <tr className="border-b border-[#EEEEEE] text-[11px] font-medium text-[#777777]">
                      <th className="py-2.5 pl-5 pr-2 font-medium">Title</th>
                      <th className="px-2 py-2.5 font-medium">Account</th>
                      <th className="hidden px-2 py-2.5 font-medium sm:table-cell">
                        Date
                      </th>
                      <th className="py-2.5 pl-2 pr-5 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F2F2] text-xs">
                    {filteredTransactions.map((txn) => (
                      <tr key={txn.id} className="hover:bg-[#FAFAFA]">
                        <td className="py-3 pl-5 pr-2">
                          <div className="font-medium text-[#111111]">
                            {txn.title}
                          </div>
                          <div className="text-[11px] text-[#777777]">
                            {txn.category?.name ?? "Uncategorized"}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-2 py-3 text-[#555555] tabular-nums">
                          {txn.bankAccount.nickname || txn.bankAccount.bankName}{" "}
                          •••• {txn.bankAccount.last4}
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-3 text-[#666666] tabular-nums sm:table-cell">
                          {formatDateDisplay(txn.date)}
                        </td>
                        <td
                          className={`whitespace-nowrap py-3 pl-2 pr-5 text-right font-semibold tabular-nums ${
                            txn.type === "INCOME"
                              ? "text-emerald-700"
                              : "text-[#111111]"
                          }`}
                        >
                          {txn.type === "INCOME" ? "+" : ""}
                          {formatINRFull(Number(txn.amount) || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
