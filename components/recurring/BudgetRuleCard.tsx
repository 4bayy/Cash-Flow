"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import {
  formatINRWhole,
  type RecurringPlannerMetrics,
} from "@/features/recurring-expense/services/recurring-planner";

interface BudgetRuleCardProps {
  metrics: RecurringPlannerMetrics;
  onIncomeChange: (nextIncome: number) => void;
}

export default function BudgetRuleCard({
  metrics,
  onIncomeChange,
}: BudgetRuleCardProps) {
  const [incomeDraft, setIncomeDraft] = useState(
    metrics.monthlyIncome.toFixed(2),
  );

  const handleIncomeChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    setIncomeDraft(cleaned);
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onIncomeChange(parsed);
    }
  };

  const handleIncomeBlur = () => {
    const parsed = Number(incomeDraft);
    const safe = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    setIncomeDraft(safe.toFixed(2));
    onIncomeChange(safe);
  };

  const alertMessage = (() => {
    if (metrics.monthlyIncome <= 0) {
      return "Enter your monthly income above to evaluate your 50/30/20 recurring targets.";
    }
    if (metrics.savingsShortfall > 0) {
      return `Savings are below 20%. Add ${formatINRWhole(metrics.savingsShortfall)} to reach your target.`;
    }
    if (metrics.needsOverage > 0) {
      return `Needs exceed 50% by ${formatINRWhole(metrics.needsOverage)}. Review fixed commitments to stay balanced.`;
    }
    if (metrics.wantsOverage > 0) {
      return `Wants exceed 30% by ${formatINRWhole(metrics.wantsOverage)}. Consider trimming discretionary subscriptions.`;
    }
    return "Your recurring plan meets the 50/30/20 target allocation for this month.";
  })();

  const isWarning =
    metrics.monthlyIncome > 0 &&
    (metrics.savingsShortfall > 0 ||
      metrics.needsOverage > 0 ||
      metrics.wantsOverage > 0);

  return (
    <section className="rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6">
      {/* Top Row: Monthly income + Totals */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="w-full sm:max-w-[260px]">
          <label
            htmlFor="recurring-monthly-income"
            className="block text-xs font-medium text-[#444444]"
          >
            Monthly income
          </label>
          <div className="mt-1.5 flex h-10 items-center rounded-lg border border-[#E5E5E5] bg-white px-3 focus-within:border-[#111111]">
            <span className="mr-2 text-sm font-medium text-[#444444]">₹</span>
            <input
              id="recurring-monthly-income"
              type="text"
              inputMode="decimal"
              value={incomeDraft}
              onChange={(e) => handleIncomeChange(e.target.value)}
              onBlur={handleIncomeBlur}
              className="w-full border-0 bg-transparent p-0 text-sm font-semibold text-[#111111] outline-none focus:outline-none tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div>
            <div className="text-xs text-[#666666]">Planned recurring</div>
            <div className="mt-0.5 text-lg font-bold text-[#111111] tabular-nums">
              {formatINRWhole(metrics.plannedTotal)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#666666]">Unallocated</div>
            <div
              className={`mt-0.5 text-lg font-bold tabular-nums ${
                metrics.unallocated < 0 ? "text-rose-600" : "text-[#111111]"
              }`}
            >
              {formatINRWhole(metrics.unallocated)}
            </div>
          </div>
        </div>
      </div>

      {/* 50/30/20 Progress Columns */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        {metrics.buckets.map((bucket) => {
          const actualWidth =
            metrics.monthlyIncome > 0
              ? Math.min(bucket.incomePct, 100)
              : 0;
          const targetWidth = bucket.targetPct;
          const hasShortfall =
            bucket.key === "SAVE" &&
            metrics.monthlyIncome > 0 &&
            bucket.shortfall > 0;

          return (
            <div key={bucket.key} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111111]">
                  {bucket.label}
                </span>
                <span className="text-[#777777] tabular-nums">
                  Target {formatINRWhole(bucket.targetAmount)}
                </span>
              </div>

              <div className="text-2xl font-bold tracking-tight text-[#111111] tabular-nums">
                {formatINRWhole(bucket.actualAmount)}
              </div>

              {/* Track */}
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#EEEEEE]">
                {hasShortfall && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${Math.min(targetWidth * 4, 100)}%`,
                      backgroundImage:
                        "repeating-linear-gradient(135deg, #222222 0 3px, #ffffff 3px 6px)",
                      opacity: 0.75,
                    }}
                  />
                )}
                <div
                  className="relative h-full rounded-full bg-[#111111] transition-all duration-300"
                  style={{
                    width: `${
                      bucket.targetAmount > 0
                        ? Math.min(
                            (bucket.actualAmount / bucket.targetAmount) *
                              (hasShortfall ? targetWidth * 4 : 100),
                            100,
                          )
                        : actualWidth
                    }%`,
                  }}
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#666666] tabular-nums">
                {hasShortfall && (
                  <Info
                    className="h-3.5 w-3.5 shrink-0 text-[#111111]"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {bucket.incomePct.toFixed(1)}% of income
                  {hasShortfall
                    ? ` · ${formatINRWhole(bucket.shortfall)} short`
                    : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alert Callout */}
      <div
        role="status"
        className={`mt-5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
          isWarning
            ? "border-[#111111] bg-white text-[#111111]"
            : "border-[#E5E5E5] bg-[#FAFAFA] text-[#444444]"
        }`}
      >
        <Info className="h-4 w-4 shrink-0 text-[#111111]" aria-hidden="true" />
        <span className="font-medium">{alertMessage}</span>
      </div>
    </section>
  );
}
