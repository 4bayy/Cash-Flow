import type { SerializedRecurringExpense } from "../types/recurring-expense.types";

export type BucketKey = "NEED" | "WANT" | "SAVE";

export interface RecurringPlannerMetrics {
  monthlyIncome: number;
  plannedTotal: number;
  unallocated: number;
  doneCount: number;
  totalCount: number;
  buckets: {
    key: BucketKey;
    label: string;
    targetPct: number;
    targetAmount: number;
    actualAmount: number;
    incomePct: number;
    shortfall: number;
  }[];
  savingsShortfall: number;
  needsOverage: number;
  wantsOverage: number;
}

export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function formatINRWhole(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatINRDecimal(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function computeRecurringMetrics(
  items: SerializedRecurringExpense[],
  doneIds: ReadonlySet<string>,
  monthlyIncome: number,
): RecurringPlannerMetrics {
  const activeItems = items.filter((item) => item.isActive);
  let needSum = 0;
  let wantSum = 0;
  let saveSum = 0;

  for (const item of activeItems) {
    const amt = Number(item.amount) || 0;
    if (item.bucket === "NEED") needSum += amt;
    else if (item.bucket === "WANT") wantSum += amt;
    else if (item.bucket === "SAVE") saveSum += amt;
  }

  const plannedTotal = needSum + wantSum + saveSum;
  const unallocated = monthlyIncome - plannedTotal;

  const safeIncome = monthlyIncome > 0 ? monthlyIncome : 0;
  const needTarget = safeIncome * 0.5;
  const wantTarget = safeIncome * 0.3;
  const saveTarget = safeIncome * 0.2;

  const buckets: RecurringPlannerMetrics["buckets"] = [
    {
      key: "NEED",
      label: "Needs · 50%",
      targetPct: 50,
      targetAmount: needTarget,
      actualAmount: needSum,
      incomePct: safeIncome > 0 ? (needSum / safeIncome) * 100 : 0,
      shortfall: Math.max(needTarget - needSum, 0),
    },
    {
      key: "WANT",
      label: "Wants · 30%",
      targetPct: 30,
      targetAmount: wantTarget,
      actualAmount: wantSum,
      incomePct: safeIncome > 0 ? (wantSum / safeIncome) * 100 : 0,
      shortfall: Math.max(wantTarget - wantSum, 0),
    },
    {
      key: "SAVE",
      label: "Save / invest · 20%",
      targetPct: 20,
      targetAmount: saveTarget,
      actualAmount: saveSum,
      incomePct: safeIncome > 0 ? (saveSum / safeIncome) * 100 : 0,
      shortfall: Math.max(saveTarget - saveSum, 0),
    },
  ];

  const doneCount = activeItems.filter((item) => doneIds.has(item.id)).length;

  return {
    monthlyIncome,
    plannedTotal,
    unallocated,
    doneCount,
    totalCount: activeItems.length,
    buckets,
    savingsShortfall: Math.max(saveTarget - saveSum, 0),
    needsOverage: Math.max(needSum - needTarget, 0),
    wantsOverage: Math.max(wantSum - wantTarget, 0),
  };
}

export function getRecurringCardSpend(
  items: SerializedRecurringExpense[],
  creditCardId: string,
): number {
  return items
    .filter((item) => item.isActive && item.creditCardId === creditCardId)
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

