"use client";

import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  ChevronDown,
  Download,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/lib/types";
import ExpenseUploadModal from "../ExpenseUploadModel";

export type DateRangePreset = "all" | "this_month" | "last_30" | "last_7";

interface ExpenseToolbarProps {
  recordCount: number;
  totalCount: number;
  search: string;
  category: string;
  dateRange: DateRangePreset;
  onSearch: (value: string) => void;
  onCategoryChange: (category: string) => void;
  onDateRangeChange: (range: DateRangePreset) => void;
  onResetFilters: () => void;
  onExport: () => void;
  onAddExpense: () => void;
  onUpload?: (data: FormData) => void;
}

const DATE_RANGE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "this_month", label: "This Month" },
  { value: "last_30", label: "Last 30 Days" },
  { value: "last_7", label: "Last 7 Days" },
];

export default function ExpenseToolbar({
  recordCount,
  totalCount,
  search,
  category,
  dateRange,
  onSearch,
  onCategoryChange,
  onDateRangeChange,
  onResetFilters,
  onExport,
  onAddExpense,
  onUpload,
}: ExpenseToolbarProps) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isEditable) return;

      e.preventDefault();
      searchInputRef.current?.focus();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasActiveFilters =
    search.trim().length > 0 || category !== "all" || dateRange !== "all";

  return (
    <section className="w-full space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
              Spending Overview
            </h1>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 shadow-2xs tabular-nums">
              {recordCount === totalCount
                ? `${totalCount} ${totalCount === 1 ? "record" : "records"}`
                : `${recordCount} of ${totalCount}`}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Monitor cash outflow, category trends, and recent transactions at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 sm:text-sm"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Import
          </button>

          <button
            type="button"
            onClick={onExport}
            disabled={recordCount === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Export
          </button>

          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs sm:flex-row sm:items-center">
        {/* Search */}
        <div className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 transition focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            aria-label="Filter expenses by title, category, or note"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Filter by merchant, category, or note..."
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-900 outline-none focus:outline-none placeholder:text-slate-400"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearch("")}
              aria-label="Clear search"
              className="rounded-md border-0 bg-transparent p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-400 sm:inline-block">
              /
            </kbd>
          )}
        </div>

        {/* Category Select */}
        <div className="relative sm:w-44">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="h-10 w-full appearance-none rounded-xl border border-slate-200/80 bg-slate-50/70 pl-3 pr-9 text-sm font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {/* Period Select */}
        <div className="relative sm:w-44">
          <Calendar
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangePreset)}
            className="h-10 w-full appearance-none rounded-xl border border-slate-200/80 bg-slate-50/70 pl-9 pr-9 text-sm font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            {DATE_RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="h-10 shrink-0 rounded-xl border border-slate-200/80 bg-slate-50 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Reset
          </button>
        )}
      </div>

      <ExpenseUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={(data) => {
          onUpload?.(data);
          setUploadOpen(false);
        }}
      />
    </section>
  );
}
