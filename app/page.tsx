"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import ExpenseForm from "@/components/ExpenseForm";
import Summary from "@/components/Summary";
import ExpenseDataTable from "@/components/ui/ExpenseDataTable";
import ExpenseToolbar, {
  type DateRangePreset,
} from "@/components/ui/ExpenseToolbar";
import type { Expense, ExpenseInput } from "@/lib/types";
import { useExpenses } from "@/lib/useExpenses";

function toIsoDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function buildSampleExpenses(): ExpenseInput[] {
  return [
    {
      title: "House Rent",
      amount: 18500,
      category: "Housing",
      date: toIsoDateOffset(12),
      note: "Monthly apartment rent",
    },
    {
      title: "BigBasket Groceries",
      amount: 2480,
      category: "Food",
      date: toIsoDateOffset(10),
      note: "Weekly pantry & fresh produce",
    },
    {
      title: "BESCOM Electricity",
      amount: 1940,
      category: "Utilities",
      date: toIsoDateOffset(8),
      note: "Home electricity bill",
    },
    {
      title: "Uber Airport Ride",
      amount: 860,
      category: "Transport",
      date: toIsoDateOffset(6),
      note: "Terminal 2 drop",
    },
    {
      title: "Amazon Keyboard & Stand",
      amount: 4299,
      category: "Shopping",
      date: toIsoDateOffset(4),
      note: "Home desk setup",
    },
    {
      title: "Swiggy Dinner",
      amount: 645,
      category: "Food",
      date: toIsoDateOffset(2),
      note: "Biryani & dessert",
    },
    {
      title: "Apollo Pharmacy",
      amount: 790,
      category: "Health",
      date: toIsoDateOffset(1),
      note: "Vitamins & prescription",
    },
    {
      title: "BookMyShow IMAX",
      amount: 1120,
      category: "Entertainment",
      date: toIsoDateOffset(0),
      note: "Weekend movie tickets",
    },
  ];
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export default function DashboardPage() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } =
    useExpenses();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  useEffect(() => {
    if (!formOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFormOpen(false);
        setEditing(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [formOpen]);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const last30Cutoff = toIsoDateOffset(30);
    const last7Cutoff = toIsoDateOffset(7);

    return expenses.filter((item) => {
      if (category !== "all" && item.category !== category) {
        return false;
      }
      if (dateRange === "this_month" && !item.date.startsWith(monthPrefix)) {
        return false;
      }
      if (dateRange === "last_30" && item.date < last30Cutoff) {
        return false;
      }
      if (dateRange === "last_7" && item.date < last7Cutoff) {
        return false;
      }
      if (query) {
        const hay = `${item.title} ${item.category} ${item.note ?? ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [expenses, search, category, dateRange]);

  const handleResetFilters = () => {
    setSearch("");
    setCategory("all");
    setDateRange("all");
  };

  const handleOpenAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditing(expense);
    setFormOpen(true);
  };

  const handleFormSubmit = (input: ExpenseInput) => {
    if (editing) {
      updateExpense(editing.id, input);
    } else {
      addExpense(input);
    }
    setFormOpen(false);
    setEditing(null);
  };

  const handleExport = () => {
    if (filteredExpenses.length === 0) return;
    const header = ["Date", "Title", "Category", "Amount (INR)", "Note"];
    const rows = filteredExpenses.map((item) => [
      item.date,
      item.title,
      item.category,
      item.amount.toFixed(2),
      item.note ?? "",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${toIsoDateOffset(0)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleLoadSample = () => {
    for (const sample of buildSampleExpenses()) {
      addExpense(sample);
    }
  };

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ExpenseToolbar
        recordCount={filteredExpenses.length}
        totalCount={expenses.length}
        search={search}
        category={category}
        dateRange={dateRange}
        onSearch={setSearch}
        onCategoryChange={setCategory}
        onDateRangeChange={setDateRange}
        onResetFilters={handleResetFilters}
        onExport={handleExport}
        onAddExpense={handleOpenAdd}
      />

      {!loaded ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
            <div className="h-52 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-2" />
            <div className="h-52 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
        </div>
      ) : (
        <>
          <Summary expenses={filteredExpenses} />
          <ExpenseDataTable
            expenses={filteredExpenses}
            totalCount={expenses.length}
            onEdit={handleOpenEdit}
            onDelete={deleteExpense}
            onAddExpense={handleOpenAdd}
            onLoadSample={handleLoadSample}
            onResetFilters={handleResetFilters}
          />
        </>
      )}

      {/* Add / Edit Expense Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit expense" : "Add expense"}
          onClick={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        >
          <div
            className="relative w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditing(null);
              }}
              aria-label="Close modal"
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-slate-100 p-0 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <ExpenseForm
              editing={editing}
              onSubmit={handleFormSubmit}
              onCancel={() => {
                setFormOpen(false);
                setEditing(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
