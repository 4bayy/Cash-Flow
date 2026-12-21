import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedCreditCard } from "@/features/credit-card/types/credit-card.types";
import type { SerializedRecurringExpense } from "./recurring-expense.types";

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

const now = new Date();
const defaultMonthStart = new Date(
  Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
);

export const SAMPLE_BANK_ACCOUNTS: SerializedBankAccount[] = [
  {
    id: "ba_hdfc_4821",
    bankName: "HDFC",
    holderName: "Abhay Krishna",
    type: "SAVINGS",
    last4: "4821",
    ifsc: "HDFC0001234",
    nickname: "HDFC",
    openingBalance: "65000.00",
    isDefault: true,
    archivedAt: null,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
  },
  {
    id: "ba_sbi_7356",
    bankName: "SBI",
    holderName: "Abhay Krishna",
    type: "SALARY",
    last4: "7356",
    ifsc: "SBIN0004321",
    nickname: "SBI",
    openingBalance: "42000.00",
    isDefault: false,
    archivedAt: null,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
  },
  {
    id: "ba_icici_1924",
    bankName: "ICICI",
    holderName: "Abhay Krishna",
    type: "CURRENT",
    last4: "1924",
    ifsc: "ICIC0002468",
    nickname: "ICICI",
    openingBalance: "39500.00",
    isDefault: false,
    archivedAt: null,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
  },
];

export const SAMPLE_CREDIT_CARDS: SerializedCreditCard[] = [
  {
    id: "cc_hdfc_4410",
    name: "HDFC Credit Card",
    last4: "4410",
    creditLimit: "100000.00",
    outstanding: "32000.00",
    dueDay: 18,
    archivedAt: null,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
  },
  {
    id: "cc_icici_8802",
    name: "ICICI Credit Card",
    last4: "8802",
    creditLimit: "60000.00",
    outstanding: "9000.00",
    dueDay: 25,
    archivedAt: null,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
  },
];

export const SAMPLE_RECURRING_EXPENSES: SerializedRecurringExpense[] = [
  {
    id: "rec_rent",
    userId: "demo_user",
    name: "Rent",
    amount: "9000",
    bucket: "NEED",
    dueDay: 1,
    paymentMethod: "BANK",
    bankAccountId: "ba_hdfc_4821",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_hdfc_4821", bankName: "HDFC", nickname: "HDFC", last4: "4821" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_electricity",
    userId: "demo_user",
    name: "Electricity",
    amount: "1200",
    bucket: "NEED",
    dueDay: 10,
    paymentMethod: "UPI",
    bankAccountId: "ba_hdfc_4821",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_hdfc_4821", bankName: "HDFC", nickname: "HDFC", last4: "4821" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_mobile_internet",
    userId: "demo_user",
    name: "Mobile & Internet",
    amount: "899",
    bucket: "NEED",
    dueDay: 12,
    paymentMethod: "CREDIT_CARD",
    bankAccountId: null,
    creditCardId: "cc_hdfc_4410",
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: null,
    creditCard: { id: "cc_hdfc_4410", name: "HDFC Credit Card", last4: "4410" },
    category: null,
  },
  {
    id: "rec_insurance",
    userId: "demo_user",
    name: "Insurance premium",
    amount: "1500",
    bucket: "NEED",
    dueDay: 15,
    paymentMethod: "BANK",
    bankAccountId: "ba_sbi_7356",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_sbi_7356", bankName: "SBI", nickname: "SBI", last4: "7356" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_loan_emi",
    userId: "demo_user",
    name: "Loan EMI",
    amount: "4000",
    bucket: "NEED",
    dueDay: 5,
    paymentMethod: "BANK",
    bankAccountId: "ba_hdfc_4821",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_hdfc_4821", bankName: "HDFC", nickname: "HDFC", last4: "4821" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_netflix",
    userId: "demo_user",
    name: "Netflix",
    amount: "649",
    bucket: "WANT",
    dueDay: 8,
    paymentMethod: "CREDIT_CARD",
    bankAccountId: null,
    creditCardId: "cc_icici_8802",
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: null,
    creditCard: { id: "cc_icici_8802", name: "ICICI Credit Card", last4: "8802" },
    category: null,
  },
  {
    id: "rec_spotify",
    userId: "demo_user",
    name: "Spotify",
    amount: "119",
    bucket: "WANT",
    dueDay: 20,
    paymentMethod: "UPI",
    bankAccountId: "ba_hdfc_4821",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_hdfc_4821", bankName: "HDFC", nickname: "HDFC", last4: "4821" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_gym",
    userId: "demo_user",
    name: "Gym",
    amount: "1500",
    bucket: "WANT",
    dueDay: 3,
    paymentMethod: "CASH",
    bankAccountId: null,
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: null,
    creditCard: null,
    category: null,
  },
  {
    id: "rec_mf_sip",
    userId: "demo_user",
    name: "Mutual fund SIP",
    amount: "5000",
    bucket: "SAVE",
    dueDay: 7,
    paymentMethod: "BANK",
    bankAccountId: "ba_hdfc_4821",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_hdfc_4821", bankName: "HDFC", nickname: "HDFC", last4: "4821" },
    creditCard: null,
    category: null,
  },
  {
    id: "rec_rd",
    userId: "demo_user",
    name: "Recurring deposit",
    amount: "2000",
    bucket: "SAVE",
    dueDay: 7,
    paymentMethod: "BANK",
    bankAccountId: "ba_sbi_7356",
    creditCardId: null,
    categoryId: null,
    isActive: true,
    startMonth: defaultMonthStart,
    createdAt: defaultMonthStart,
    updatedAt: defaultMonthStart,
    bankAccount: { id: "ba_sbi_7356", bankName: "SBI", nickname: "SBI", last4: "7356" },
    creditCard: null,
    category: null,
  },
];

export const INITIAL_DONE_IDS = [
  "rec_rent",
  "rec_loan_emi",
  "rec_netflix",
  "rec_gym",
  "rec_mf_sip",
  "rec_rd",
];
