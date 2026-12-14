"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Car,
  ChevronLeft,
  ChevronRight,
  Film,
  HeartPulse,
  Home,
  Pencil,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { Category, Expense } from "@/lib/types";

interface ExpenseDataTableProps {
  expenses: Expense[];
  totalCount: number;
  onEdit?: (expense: Expense) => void;
  onDelete?: (id: string) => void;
  onAddExpense?: () => void;
  onLoadSample?: () => void;
  onResetFilters?: () => void;
}

type SortKey = "date" | "amount" | "title";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 7;

const CATEGORY_META: Record<
  Category,
  { icon: LucideIcon; badge: string; iconBg: string }
> = {
  Food: {
    icon: Utensils,
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200/60",
    iconBg: "bg-indigo-50 text-indigo-600",
  },
  Transport: {
    icon: Car,
    badge: "bg-sky-50 text-sky-700 border-sky-200/60",
    iconBg: "bg-sky-50 text-sky-600",
  },
  Housing: {
    icon: Home,
    badge: "bg-violet-50 text-violet-700 border-violet-200/60",
    iconBg: "bg-violet-50 text-violet-600",
  },
  Utilities: {
    icon: Zap,
    badge: "bg-amber-50 text-amber-700 border-amber-200/60",
    iconBg: "bg-amber-50 text-amber-600",
  },
  Shopping: {
    icon: ShoppingBag,
    badge: "bg-pink-50 text-pink-700 border-pink-200/60",
    iconBg: "bg-pink-50 text-pink-600",
  },
  Health: {
    icon: HeartPulse,
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    iconBg: "bg-emerald-50 text-emerald-600",
  },
  Entertainment: {
    icon: Film,
    badge: "bg-orange-50 text-orange-700 border-orange-200/60",
    iconBg: "bg-orange-50 text-orange-600",
  },
  Other: {
    icon: Receipt,
    badge: "bg-slate-100 text-slate-700 border-slate-200/80",
    iconBg: "bg-slate-100 text-slate-600",
  },
};

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ExpenseDataTable({
  expenses,
  totalCount,
  onEdit,
  onDelete,
  onAddExpense,
  onLoadSample,
  onResetFilters,
}: ExpenseDataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    const copy = [...expenses];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "amount") {
        cmp = a.amount - b.amount;
      } else if (sortKey === "title") {
        cmp = a.title.localeCompare(b.title);
      } else {
        cmp = a.date.localeCompare(b.date);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [expenses, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const paginated = sorted.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "title" ? "asc" : "desc");
    }
    setPage(0);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            Recent Transactions
          </h2>
          {sorted.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {sorted.length}
            </span>
          )}
        </div>

        <Link
          href="/expenses"
          className="text-xs font-semibold text-indigo-600 no-underline transition hover:text-indigo-700"
        >
          Manage all →
        </Link>
      </div>

      {/* Empty States */}
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Receipt className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            {totalCount === 0
              ? "No transactions recorded yet"
              : "No matching transactions"}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {totalCount === 0
              ? "Add your first expense to track your monthly spending, or load realistic sample data to preview the dashboard."
              : "Try clearing or adjusting your search query, category, or date range filter."}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {totalCount === 0 ? (
              <>
                {onAddExpense && (
                  <button
                    type="button"
                    onClick={onAddExpense}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Expense
                  </button>
                )}
                {onLoadSample && (
                  <button
                    type="button"
                    onClick={onLoadSample}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    Load sample data
                  </button>
                )}
              </>
            ) : (
              onResetFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Reset filters
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("title")}
                      className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Transaction {renderSortIcon("title")}
                    </button>
                  </th>
                  <th className="hidden px-3 py-3 sm:table-cell">Category</th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("date")}
                      className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Date {renderSortIcon("date")}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("amount")}
                      className="ml-auto inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Amount {renderSortIcon("amount")}
                    </button>
                  </th>
                  {(onEdit || onDelete) && (
                    <th className="py-3 pl-2 pr-5 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {paginated.map((expense) => {
                  const meta = CATEGORY_META[expense.category] ?? CATEGORY_META.Other;
                  const Icon = meta.icon;

                  return (
                    <tr
                      key={expense.id}
                      className="group transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-900">
                              {expense.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                              <span className="sm:hidden">{expense.category}</span>
                              {expense.note && (
                                <span className="truncate max-w-[240px]">
                                  {expense.note}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="hidden px-3 py-3.5 sm:table-cell">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}
                        >
                          {expense.category}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-slate-500 tabular-nums sm:text-sm">
                        {formatDisplayDate(expense.date)}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatMoney(expense.amount)}
                      </td>

                      {(onEdit || onDelete) && (
                        <td className="py-3.5 pl-2 pr-5 text-right">
                          <div className="inline-flex items-center justify-end gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            {onEdit && (
                              <button
                                type="button"
                                onClick={() => onEdit(expense)}
                                aria-label={`Edit ${expense.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-transparent p-0 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                            {onDelete && (
                              <button
                                type="button"
                                onClick={() => onDelete(expense.id)}
                                aria-label={`Delete ${expense.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-transparent p-0 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {safePage * PAGE_SIZE + 1}–
                {Math.min((safePage + 1) * PAGE_SIZE, sorted.length)} of{" "}
                {sorted.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="px-2 font-medium text-slate-700 tabular-nums">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
