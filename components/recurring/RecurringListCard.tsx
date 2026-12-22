"use client";

import { useState } from "react";
import { Check, CreditCard as CardIcon, Pencil, Trash2 } from "lucide-react";
import type { SerializedRecurringExpense } from "@/features/recurring-expense/types/recurring-expense.types";
import {
  formatINRWhole,
  formatOrdinalDay,
} from "@/features/recurring-expense/services/recurring-planner";

interface RecurringListCardProps {
  items: SerializedRecurringExpense[];
  doneIds: ReadonlySet<string>;
  onToggleDone: (id: string) => void;
  onEdit: (item: SerializedRecurringExpense) => void;
  onDelete: (id: string) => void;
}

type StatusFilter = "all" | "pending" | "done";

const BUCKET_META: Record<
  "NEED" | "WANT" | "SAVE",
  { label: string; className: string }
> = {
  NEED: {
    label: "Need",
    className: "bg-[#111111] text-white border-[#111111]",
  },
  WANT: {
    label: "Want",
    className: "bg-white text-[#222222] border-[#DCDCDC]",
  },
  SAVE: {
    label: "Save",
    className: "bg-white text-[#222222] border-[#DCDCDC]",
  },
};

function formatPaidVia(item: SerializedRecurringExpense): {
  label: string;
  isCard: boolean;
} {
  if (item.paymentMethod === "CREDIT_CARD") {
    return {
      label: item.creditCard?.name ?? "Credit Card",
      isCard: true,
    };
  }
  if (item.paymentMethod === "BANK") {
    const bankLabel = item.bankAccount?.nickname || item.bankAccount?.bankName;
    return {
      label: bankLabel ? `Bank – ${bankLabel}` : "Bank",
      isCard: false,
    };
  }
  if (item.paymentMethod === "UPI") {
    return { label: "UPI", isCard: false };
  }
  return { label: "Cash", isCard: false };
}

export default function RecurringListCard({
  items,
  doneIds,
  onToggleDone,
  onEdit,
  onDelete,
}: RecurringListCardProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const activeItems = items.filter((item) => item.isActive);
  const doneCount = activeItems.filter((item) => doneIds.has(item.id)).length;

  const filtered = activeItems.filter((item) => {
    if (filter === "done") return doneIds.has(item.id);
    if (filter === "pending") return !doneIds.has(item.id);
    return true;
  });

  return (
    <section className="rounded-2xl border border-[#E5E5E5] bg-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEE] px-5 py-4">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-[#111111]">
            This month&apos;s list
          </h2>
          <div className="inline-flex rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-0.5 text-[11px]">
            {(["all", "pending", "done"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md border-0 px-2 py-1 font-medium capitalize transition ${
                  filter === tab
                    ? "bg-white text-[#111111] shadow-2xs"
                    : "bg-transparent text-[#666666] hover:text-[#111111]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs font-medium text-[#666666] tabular-nums">
          {doneCount} of {activeItems.length} done
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-12 text-center text-xs text-[#777777]">
          {activeItems.length === 0
            ? "No recurring expenses added yet. Click “+ Add Recurring Expense” to get started."
            : `No ${filter} recurring items for this month.`}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EEEEEE] text-[11px] font-medium text-[#777777]">
                <th className="w-10 py-2.5 pl-5 pr-2">
                  <span className="sr-only">Done</span>
                </th>
                <th className="py-2.5 pr-3 font-medium">Expense</th>
                <th className="px-2 py-2.5 font-medium">Type</th>
                <th className="px-2 py-2.5 font-medium">Due</th>
                <th className="hidden px-2 py-2.5 font-medium sm:table-cell">
                  Paid via
                </th>
                <th className="py-2.5 pl-2 pr-3 text-right font-medium">
                  Amount
                </th>
                <th className="w-16 py-2.5 pr-4">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F2F2] text-xs sm:text-sm">
              {filtered.map((item) => {
                const isDone = doneIds.has(item.id);
                const bucket = BUCKET_META[item.bucket];
                const paidVia = formatPaidVia(item);

                return (
                  <tr
                    key={item.id}
                    className="group transition-colors hover:bg-[#FAFAFA]"
                  >
                    <td className="py-3.5 pl-5 pr-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark ${item.name} as ${isDone ? "pending" : "done"}`}
                        onClick={() => onToggleDone(item.id)}
                        className={`flex h-4 w-4 items-center justify-center rounded-[4px] border p-0 transition ${
                          isDone
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[#C4C4C4] bg-white hover:border-[#111111]"
                        }`}
                      >
                        {isDone && (
                          <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 pr-3">
                      <span
                        className={`font-medium transition ${
                          isDone
                            ? "text-[#888888] line-through"
                            : "text-[#111111]"
                        }`}
                      >
                        {item.name}
                      </span>
                      <div className="mt-0.5 text-[11px] text-[#777777] sm:hidden">
                        {paidVia.label}
                      </div>
                    </td>

                    <td className="px-2 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${bucket.className}`}
                      >
                        {bucket.label}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-2 py-3.5 text-xs text-[#666666] tabular-nums">
                      {formatOrdinalDay(item.dueDay)}
                    </td>

                    <td className="hidden whitespace-nowrap px-2 py-3.5 text-xs text-[#555555] sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        {paidVia.isCard && (
                          <CardIcon
                            className="h-3.5 w-3.5 text-[#777777]"
                            aria-hidden="true"
                          />
                        )}
                        {paidVia.label}
                      </span>
                    </td>

                    <td className="whitespace-nowrap py-3.5 pl-2 pr-3 text-right font-semibold text-[#111111] tabular-nums">
                      {formatINRWhole(Number(item.amount) || 0)}
                    </td>

                    <td className="py-3.5 pr-4 text-right">
                      <div className="inline-flex items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border-0 bg-transparent p-0 text-[#666666] hover:bg-[#EEEEEE] hover:text-[#111111]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border-0 bg-transparent p-0 text-[#666666] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
