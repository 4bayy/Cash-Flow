"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/common/Modal";
import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedCreditCard } from "@/features/credit-card/types/credit-card.types";
import type { SerializedRecurringExpense } from "@/features/recurring-expense/types/recurring-expense.types";
import type { BucketKey } from "@/features/recurring-expense/services/recurring-planner";

export type RecurringFormPayload = {
  name: string;
  amount: string;
  bucket: BucketKey;
  dueDay: number;
  paymentMethod: "UPI" | "CASH" | "BANK" | "CREDIT_CARD";
  bankAccountId: string | null;
  creditCardId: string | null;
  startMonth: string;
};

interface RecurringExpenseModalProps {
  isOpen: boolean;
  editing: SerializedRecurringExpense | null;
  defaultMonth: string;
  bankAccounts: SerializedBankAccount[];
  creditCards: SerializedCreditCard[];
  onClose: () => void;
  onSave: (payload: RecurringFormPayload) => void;
}

const BUCKET_OPTIONS: { value: BucketKey; label: string }[] = [
  { value: "NEED", label: "Need (50%)" },
  { value: "WANT", label: "Want (30%)" },
  { value: "SAVE", label: "Save / invest (20%)" },
];

const PAYMENT_OPTIONS: {
  value: "BANK" | "UPI" | "CREDIT_CARD" | "CASH";
  label: string;
}[] = [
  { value: "BANK", label: "Bank transfer" },
  { value: "UPI", label: "UPI" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "CASH", label: "Cash" },
];

export default function RecurringExpenseModal({
  isOpen,
  editing,
  defaultMonth,
  bankAccounts,
  creditCards,
  onClose,
  onSave,
}: RecurringExpenseModalProps) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [bucket, setBucket] = useState<BucketKey>("NEED");
  const [dueDay, setDueDay] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI" | "CASH" | "BANK" | "CREDIT_CARD"
  >("BANK");
  const [bankAccountId, setBankAccountId] = useState<string>("");
  const [creditCardId, setCreditCardId] = useState<string>("");
  const [startMonth, setStartMonth] = useState(defaultMonth);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (editing) {
      setName(editing.name);
      setAmount(editing.amount);
      setBucket(editing.bucket);
      setDueDay(String(editing.dueDay));
      setPaymentMethod(editing.paymentMethod);
      setBankAccountId(editing.bankAccountId ?? bankAccounts[0]?.id ?? "");
      setCreditCardId(editing.creditCardId ?? creditCards[0]?.id ?? "");
      const m = new Date(editing.startMonth);
      const ym = Number.isNaN(m.getTime())
        ? defaultMonth
        : `${m.getUTCFullYear()}-${String(m.getUTCMonth() + 1).padStart(2, "0")}`;
      setStartMonth(ym);
    } else {
      setName("");
      setAmount("");
      setBucket("NEED");
      setDueDay("1");
      setPaymentMethod("BANK");
      setBankAccountId(bankAccounts[0]?.id ?? "");
      setCreditCardId(creditCards[0]?.id ?? "");
      setStartMonth(defaultMonth);
    }
    setError("");
  }, [isOpen, editing, defaultMonth, bankAccounts, creditCards]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter an expense name.");
      return;
    }
    if (
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(amount.trim()) ||
      Number(amount) <= 0
    ) {
      setError("Amount must be greater than 0 (up to 2 decimal places).");
      return;
    }
    const dayNum = Number(dueDay);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) {
      setError("Due day must be between 1 and 31.");
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(startMonth)) {
      setError("Please select a valid start month.");
      return;
    }

    onSave({
      name: name.trim(),
      amount: amount.trim(),
      bucket,
      dueDay: dayNum,
      paymentMethod,
      bankAccountId:
        paymentMethod === "BANK" || paymentMethod === "UPI"
          ? bankAccountId || null
          : null,
      creditCardId:
        paymentMethod === "CREDIT_CARD" ? creditCardId || null : null,
      startMonth,
    });
  };

  const inputClass =
    "mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] outline-none focus:border-[#111111]";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? "Edit Recurring Expense" : "Add Recurring Expense"}
      description="Map each monthly commitment to Needs, Wants, or Savings."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="rec-name"
            className="block text-xs font-medium text-[#444444]"
          >
            Expense Name
          </label>
          <input
            id="rec-name"
            required
            placeholder="e.g. House Rent, Netflix, Mutual fund SIP"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="rec-amount"
              className="block text-xs font-medium text-[#444444]"
            >
              Amount (INR)
            </label>
            <input
              id="rec-amount"
              required
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label
              htmlFor="rec-dueday"
              className="block text-xs font-medium text-[#444444]"
            >
              Due Day (1–31)
            </label>
            <input
              id="rec-dueday"
              required
              type="number"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#444444]">
            50/30/20 Bucket
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {BUCKET_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setBucket(opt.value)}
                className={`h-9 rounded-lg border px-2 text-xs font-medium transition ${
                  bucket === opt.value
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#E5E5E5] bg-white text-[#444444] hover:bg-[#F5F5F5]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="rec-method"
              className="block text-xs font-medium text-[#444444]"
            >
              Payment Method
            </label>
            <select
              id="rec-method"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value as "UPI" | "CASH" | "BANK" | "CREDIT_CARD",
                )
              }
              className={inputClass}
            >
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rec-start-month"
              className="block text-xs font-medium text-[#444444]"
            >
              Start Month
            </label>
            <input
              id="rec-start-month"
              type="month"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {(paymentMethod === "BANK" || paymentMethod === "UPI") && (
          <div>
            <label
              htmlFor="rec-bank"
              className="block text-xs font-medium text-[#444444]"
            >
              Bank Account
            </label>
            <select
              id="rec-bank"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
              className={inputClass}
            >
              <option value="">None / Unspecified</option>
              {bankAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.nickname || acc.bankName} (•••• {acc.last4})
                </option>
              ))}
            </select>
          </div>
        )}

        {paymentMethod === "CREDIT_CARD" && (
          <div>
            <label
              htmlFor="rec-card"
              className="block text-xs font-medium text-[#444444]"
            >
              Credit Card
            </label>
            <select
              id="rec-card"
              value={creditCardId}
              onChange={(e) => setCreditCardId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select credit card</option>
              {creditCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (•••• {card.last4})
                </option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs text-rose-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-[#EEEEEE] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#DDDDDD] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#F5F5F5]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#333333]"
          >
            {editing ? "Save Changes" : "Add Recurring Expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
