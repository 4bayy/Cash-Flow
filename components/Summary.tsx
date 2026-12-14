"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  PieChart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { Expense } from "@/lib/types";

interface ExpenseSummaryProps {
  expenses: Expense[];
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#4f46e5",
  Transport: "#0ea5e9",
  Housing: "#8b5cf6",
  Utilities: "#f59e0b",
  Shopping: "#ec4899",
  Health: "#10b981",
  Entertainment: "#f97316",
  Other: "#64748b",
};

function splitINR(value: number): { whole: string; decimal: string } {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  const [whole, decimal = "00"] = formatted.split(".");
  return { whole, decimal };
}

function formatCompactINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatFullINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function toLocalDateKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function ExpenseSummary({ expenses }: ExpenseSummaryProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const validExpenses = useMemo(
    () =>
      Array.isArray(expenses)
        ? expenses.filter(
            (e): e is Expense =>
              Boolean(e) &&
              typeof e.amount === "number" &&
              Number.isFinite(e.amount) &&
              typeof e.date === "string",
          )
        : [],
    [expenses],
  );

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    let total = 0;
    let thisMonthTotal = 0;
    let thisMonthCount = 0;
    let prevMonthTotal = 0;
    const byCategory = new Map<string, number>();

    for (const item of validExpenses) {
      total += item.amount;
      if (item.date.startsWith(currentMonthKey)) {
        thisMonthTotal += item.amount;
        thisMonthCount += 1;
      } else if (item.date.startsWith(prevMonthKey)) {
        prevMonthTotal += item.amount;
      }
      byCategory.set(
        item.category,
        (byCategory.get(item.category) ?? 0) + item.amount,
      );
    }

    const avg = validExpenses.length > 0 ? total / validExpenses.length : 0;

    const categoryBreakdown = Array.from(byCategory.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        pct: total > 0 ? (amount / total) * 100 : 0,
        color: CATEGORY_COLORS[name] ?? "#64748b",
      }))
      .sort((a, b) => b.amount - a.amount);

    const topCategory = categoryBreakdown[0] ?? null;

    let monthDeltaPct: number | null = null;
    if (prevMonthTotal > 0) {
      monthDeltaPct = ((thisMonthTotal - prevMonthTotal) / prevMonthTotal) * 100;
    }

    const currentMonthLabel = now.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });

    return {
      total,
      thisMonthTotal,
      thisMonthCount,
      avg,
      monthDeltaPct,
      currentMonthLabel,
      categoryBreakdown,
      topCategory,
    };
  }, [validExpenses]);

  const dailySeries = useMemo(() => {
    // Build a 14-day window ending on the latest transaction date (or today).
    let anchor = new Date();
    if (validExpenses.length > 0) {
      const latestStr = validExpenses.reduce(
        (max, item) => (item.date > max ? item.date : max),
        validExpenses[0].date,
      );
      const parsed = new Date(`${latestStr}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        anchor = parsed;
      }
    }

    const totalsByDay = new Map<string, number>();
    for (const item of validExpenses) {
      totalsByDay.set(item.date, (totalsByDay.get(item.date) ?? 0) + item.amount);
    }

    const days: { key: string; label: string; shortLabel: string; amount: number }[] = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() - offset);
      const key = toLocalDateKey(d);
      days.push({
        key,
        label: d.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
        shortLabel: d.toLocaleDateString("en-IN", { day: "numeric" }),
        amount: totalsByDay.get(key) ?? 0,
      });
    }

    const maxAmount = Math.max(...days.map((d) => d.amount), 0);
    const peakDay =
      maxAmount > 0
        ? days.reduce((best, cur) => (cur.amount > best.amount ? cur : best), days[0])
        : null;

    return { days, maxAmount, peakDay };
  }, [validExpenses]);

  const totalParts = splitINR(stats.total);
  const monthParts = splitINR(stats.thisMonthTotal);
  const avgParts = splitINR(stats.avg);

  const width = 560;
  const height = 148;
  const padX = 12;
  const padTop = 16;
  const padBottom = 10;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;
  const ceiling = dailySeries.maxAmount > 0 ? dailySeries.maxAmount * 1.15 : 100;

  const chartPoints = dailySeries.days.map((day, idx) => {
    const x =
      padX + (idx / Math.max(dailySeries.days.length - 1, 1)) * usableW;
    const y =
      padTop + usableH - (day.amount / ceiling) * usableH;
    return { ...day, x, y };
  });

  const linePoints = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints =
    chartPoints.length > 0
      ? `${chartPoints[0].x},${padTop + usableH} ${linePoints} ${chartPoints[chartPoints.length - 1].x},${padTop + usableH}`
      : "";

  const activePoint =
    hoveredIdx !== null ? chartPoints[hoveredIdx] ?? null : null;

  return (
    <section className="w-full space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {/* Total Spend */}
        <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/80 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Spend
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline whitespace-nowrap text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-[26px]">
            <span className="mr-0.5 text-lg font-semibold text-slate-400">₹</span>
            {totalParts.whole}
            <span className="text-sm font-medium text-slate-400">
              .{totalParts.decimal}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs">
            {stats.monthDeltaPct !== null ? (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium ${
                  stats.monthDeltaPct <= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {stats.monthDeltaPct <= 0 ? (
                  <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                )}
                {Math.abs(stats.monthDeltaPct).toFixed(1)}% vs last month
              </span>
            ) : (
              <span className="text-slate-500">
                Across {validExpenses.length}{" "}
                {validExpenses.length === 1 ? "entry" : "entries"}
              </span>
            )}
          </div>
        </div>

        {/* This Month */}
        <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/80 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              This Month
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline whitespace-nowrap text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-[26px]">
            <span className="mr-0.5 text-lg font-semibold text-slate-400">₹</span>
            {monthParts.whole}
            <span className="text-sm font-medium text-slate-400">
              .{monthParts.decimal}
            </span>
          </div>

          <p className="mt-2 text-xs font-medium text-slate-500">
            {stats.currentMonthLabel} • {stats.thisMonthCount}{" "}
            {stats.thisMonthCount === 1 ? "entry" : "entries"}
          </p>
        </div>

        {/* Average / Entry */}
        <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/80 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Avg / Entry
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline whitespace-nowrap text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-[26px]">
            <span className="mr-0.5 text-lg font-semibold text-slate-400">₹</span>
            {avgParts.whole}
            <span className="text-sm font-medium text-slate-400">
              .{avgParts.decimal}
            </span>
          </div>

          <p className="mt-2 truncate text-xs text-slate-500">
            {stats.topCategory
              ? `Top category: ${stats.topCategory.name} (${Math.round(stats.topCategory.pct)}%)`
              : "No transactions logged yet"}
          </p>
        </div>
      </div>

      {/* Analytics Row: Outflow Trend + Category Share */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        {/* Daily Outflow Trend */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Daily Outflow Trend
                </h2>
                <p className="text-xs text-slate-500">14-day spending velocity</p>
              </div>
            </div>

            {activePoint ? (
              <div className="rounded-lg border border-indigo-100 bg-indigo-50/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 tabular-nums">
                {activePoint.label}: {formatFullINR(activePoint.amount)}
              </div>
            ) : dailySeries.peakDay ? (
              <div className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 tabular-nums">
                Peak: <span className="font-semibold text-slate-900">{formatCompactINR(dailySeries.peakDay.amount)}</span> on {dailySeries.peakDay.label}
              </div>
            ) : null}
          </div>

          {validExpenses.length === 0 ? (
            <div className="mt-4 flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center text-xs text-slate-500">
              Log your first expense or load sample data to see your daily spending curve.
            </div>
          ) : (
            <div className="mt-3">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-36 w-full overflow-visible"
                role="img"
                aria-label="14-day daily outflow trend chart"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <defs>
                  <linearGradient id="outflowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padTop + usableH * (1 - ratio);
                  return (
                    <line
                      key={ratio}
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 4"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Area & Line */}
                <polygon points={areaPoints} fill="url(#outflowFill)" />
                <polyline
                  points={linePoints}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Active Guide Line */}
                {activePoint && (
                  <line
                    x1={activePoint.x}
                    y1={padTop}
                    x2={activePoint.x}
                    y2={padTop + usableH}
                    stroke="#6366f1"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                )}

                {/* Interactive Data Points */}
                {chartPoints.map((point, idx) => {
                  const isActive = hoveredIdx === idx;
                  const showDot = point.amount > 0 || isActive;
                  return (
                    <g key={point.key}>
                      {showDot && (
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={isActive ? 5 : 3}
                          fill={isActive ? "#4338ca" : "#ffffff"}
                          stroke="#4f46e5"
                          strokeWidth="2"
                        />
                      )}
                      <rect
                        x={point.x - usableW / (chartPoints.length * 2)}
                        y={0}
                        width={usableW / chartPoints.length}
                        height={height}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(idx)}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* X-axis day ticks */}
              <div className="mt-1 flex items-center justify-between px-1 text-[11px] font-medium text-slate-400 tabular-nums">
                <span>{dailySeries.days[0]?.label}</span>
                <span>{dailySeries.days[6]?.label}</span>
                <span>{dailySeries.days[dailySeries.days.length - 1]?.label}</span>
              </div>
            </div>
          )}
        </div>

        {/* Spending by Category */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <PieChart className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Top Categories
              </h2>
              <p className="text-xs text-slate-500">Share of current spend</p>
            </div>
          </div>

          {stats.categoryBreakdown.length === 0 ? (
            <div className="mt-4 flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center text-xs text-slate-500">
              Category breakdown will appear once transactions are added.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {stats.categoryBreakdown.slice(0, 4).map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                    </div>
                    <div className="font-semibold text-slate-900 tabular-nums">
                      {formatCompactINR(cat.amount)}{" "}
                      <span className="font-normal text-slate-400">
                        ({Math.round(cat.pct)}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(cat.pct, 4)}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
