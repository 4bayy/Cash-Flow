"use client";

import { useState } from "react";
import {
  Check,
  CreditCard as CardIcon,
  Info,
  Pencil,
  Plus,
} from "lucide-react";
import type { SerializedCreditCard } from "@/features/credit-card/types/credit-card.types";
import type { SerializedRecurringExpense } from "@/features/recurring-expense/types/recurring-expense.types";
import {
  formatINRWhole,
  formatOrdinalDay,
  getRecurringCardSpend,
} from "@/features/recurring-expense/services/recurring-planner";
import Modal from "@/components/common/Modal";

interface CreditCardPanelProps {
  cards: SerializedCreditCard[];
  recurringItems: SerializedRecurringExpense[];
  onUpdateOutstanding: (cardId: string, nextOutstanding: string) => void;
  onAddCard: (input: {
    name: string;
    last4: string;
    creditLimit: string;
    outstanding: string;
    dueDay: number;
  }) => void;
}

export default function CreditCardPanel({
  cards,
  recurringItems,
  onUpdateOutstanding,
  onAddCard,
}: CreditCardPanelProps) {
  const [editingCard, setEditingCard] = useState<SerializedCreditCard | null>(
    null,
  );
  const [outstandingInput, setOutstandingInput] = useState("");
  const [outstandingError, setOutstandingError] = useState("");

  const [payingCard, setPayingCard] = useState<SerializedCreditCard | null>(null);
  const [paymentInput, setPaymentInput] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [cardForm, setCardForm] = useState({
    name: "",
    last4: "",
    creditLimit: "",
    outstanding: "0",
    dueDay: "15",
  });
  const [cardFormError, setCardFormError] = useState("");

  const openEditOutstanding = (card: SerializedCreditCard) => {
    setEditingCard(card);
    setOutstandingInput(String(Number(card.outstanding) || 0));
    setOutstandingError("");
  };

  const handleSaveOutstanding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(outstandingInput.trim())) {
      setOutstandingError("Enter a valid non-negative amount.");
      return;
    }
    onUpdateOutstanding(editingCard.id, outstandingInput.trim());
    setEditingCard(null);
  };

  const openMarkPaid = (card: SerializedCreditCard) => {
    setPayingCard(card);
    setPaymentInput(String(Number(card.outstanding) || 0));
    setPaymentError("");
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingCard) return;
    const payAmt = Number(paymentInput);
    const current = Number(payingCard.outstanding) || 0;
    if (!Number.isFinite(payAmt) || payAmt <= 0) {
      setPaymentError("Payment amount must be greater than 0.");
      return;
    }
    const next = Math.max(0, current - payAmt);
    onUpdateOutstanding(payingCard.id, next.toFixed(2));
    setPayingCard(null);
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardForm.name.trim()) {
      setCardFormError("Card name is required.");
      return;
    }
    if (!/^\d{4}$/.test(cardForm.last4.trim())) {
      setCardFormError("Enter the last 4 digits only.");
      return;
    }
    if (
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(cardForm.creditLimit.trim()) ||
      Number(cardForm.creditLimit) <= 0
    ) {
      setCardFormError("Credit limit must be greater than 0.");
      return;
    }
    if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(cardForm.outstanding.trim())) {
      setCardFormError("Outstanding must be a valid non-negative amount.");
      return;
    }
    const due = Number(cardForm.dueDay);
    if (!Number.isInteger(due) || due < 1 || due > 31) {
      setCardFormError("Due day must be between 1 and 31.");
      return;
    }

    onAddCard({
      name: cardForm.name.trim(),
      last4: cardForm.last4.trim(),
      creditLimit: cardForm.creditLimit.trim(),
      outstanding: cardForm.outstanding.trim(),
      dueDay: due,
    });
    setCardForm({
      name: "",
      last4: "",
      creditLimit: "",
      outstanding: "0",
      dueDay: "15",
    });
    setCardFormError("");
    setAddOpen(false);
  };

  return (
    <section className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#111111]">Credit cards</h2>
        <button
          type="button"
          onClick={() => {
            setCardFormError("");
            setAddOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#111111] transition hover:bg-[#F5F5F5]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add card
        </button>
      </div>

      {cards.map((card, index) => {
        const limit = Number(card.creditLimit) || 0;
        const outstanding = Number(card.outstanding) || 0;
        const available = Math.max(limit - outstanding, 0);
        const utilization = limit > 0 ? Math.round((outstanding / limit) * 100) : 0;
        const aboveTarget = utilization > 30;
        const dark = index === 0 || aboveTarget;
        const recurringCharge = getRecurringCardSpend(recurringItems, card.id);

        return (
          <div
            key={card.id}
            className={`rounded-2xl border p-5 transition ${
              dark
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#E5E5E5] bg-white text-[#111111]"
            }`}
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    dark
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-[#E5E5E5] bg-[#F5F5F5] text-[#111111]"
                  }`}
                >
                  <CardIcon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{card.name}</div>
                  <div
                    className={`text-xs tabular-nums ${
                      dark ? "text-[#A3A3A3]" : "text-[#737373]"
                    }`}
                  >
                    •••• {card.last4}
                  </div>
                </div>
              </div>

              <div className="text-right text-xs">
                <div className={dark ? "text-[#A3A3A3]" : "text-[#737373]"}>
                  Due on
                </div>
                <div className="font-semibold">
                  {formatOrdinalDay(card.dueDay)} of month
                </div>
              </div>
            </div>

            {/* Limit / Outstanding / Available */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div>
                <div
                  className={`text-[11px] ${
                    dark ? "text-[#A3A3A3]" : "text-[#737373]"
                  }`}
                >
                  Limit
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatINRWhole(limit)}
                </div>
              </div>
              <div>
                <div
                  className={`text-[11px] ${
                    dark ? "text-[#A3A3A3]" : "text-[#737373]"
                  }`}
                >
                  Outstanding
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatINRWhole(outstanding)}
                </div>
              </div>
              <div>
                <div
                  className={`text-[11px] ${
                    dark ? "text-[#A3A3A3]" : "text-[#737373]"
                  }`}
                >
                  Available
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatINRWhole(available)}
                </div>
              </div>
            </div>

            {/* Utilization */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium tabular-nums">
                  Utilization {utilization}%
                </span>
                {aboveTarget ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      dark
                        ? "border-white/30 bg-white/10 text-white"
                        : "border-[#111111] bg-[#111111] text-white"
                    }`}
                  >
                    <Info className="h-3 w-3" aria-hidden="true" />
                    Above 30%
                  </span>
                ) : (
                  <span
                    className={`text-[11px] ${
                      dark ? "text-[#A3A3A3]" : "text-[#666666]"
                    }`}
                  >
                    Within 30% target
                  </span>
                )}
              </div>

              <div
                className={`relative h-2 w-full rounded-full ${
                  dark ? "bg-white/20" : "bg-[#EAEAEA]"
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    dark ? "bg-white" : "bg-[#111111]"
                  }`}
                  style={{ width: `${Math.min(utilization, 100)}%` }}
                />
                {/* 30% target tick */}
                <span
                  aria-hidden="true"
                  title="30% recommended utilization target"
                  className={`absolute top-1/2 h-3.5 w-1 -translate-y-1/2 rounded-full ${
                    dark ? "bg-white" : "bg-[#888888]"
                  }`}
                  style={{ left: "30%" }}
                />
              </div>

              <p
                className={`text-[11px] ${
                  dark ? "text-[#A3A3A3]" : "text-[#666666]"
                }`}
              >
                {formatINRWhole(recurringCharge)} of your recurring spend is
                charged to this card.
              </p>
            </div>

            {/* Card Actions */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openEditOutstanding(card)}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                  dark
                    ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
                    : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F5F5F5]"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit outstanding
              </button>

              <button
                type="button"
                disabled={outstanding <= 0}
                onClick={() => openMarkPaid(card)}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  dark
                    ? "border-white bg-white text-[#111111] hover:bg-[#F2F2F2]"
                    : "border-[#111111] bg-[#111111] text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Mark as paid
              </button>
            </div>
          </div>
        );
      })}

      {/* Edit Outstanding Modal */}
      <Modal
        isOpen={Boolean(editingCard)}
        onClose={() => setEditingCard(null)}
        title={`Edit outstanding · ${editingCard?.name ?? ""}`}
        description="Update the current billed/unbilled balance on this card."
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleSaveOutstanding} className="space-y-4">
          <div>
            <label
              htmlFor="card-outstanding-input"
              className="block text-xs font-medium text-[#444444]"
            >
              Outstanding amount (INR)
            </label>
            <input
              id="card-outstanding-input"
              type="text"
              inputMode="decimal"
              value={outstandingInput}
              onChange={(e) => {
                setOutstandingError("");
                setOutstandingInput(e.target.value);
              }}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
            />
            {outstandingError && (
              <p role="alert" className="mt-1.5 text-xs text-rose-600">
                {outstandingError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EEEEEE] pt-4">
            <button
              type="button"
              onClick={() => setEditingCard(null)}
              className="h-9 rounded-lg border border-[#DDDDDD] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#F5F5F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#333333]"
            >
              Save balance
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark as Paid Modal */}
      <Modal
        isOpen={Boolean(payingCard)}
        onClose={() => setPayingCard(null)}
        title={`Pay card · ${payingCard?.name ?? ""}`}
        description="Record a credit card payment and reduce your outstanding balance."
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleConfirmPayment} className="space-y-4">
          <div>
            <label
              htmlFor="card-payment-input"
              className="block text-xs font-medium text-[#444444]"
            >
              Payment amount (INR)
            </label>
            <input
              id="card-payment-input"
              type="text"
              inputMode="decimal"
              value={paymentInput}
              onChange={(e) => {
                setPaymentError("");
                setPaymentInput(e.target.value);
              }}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
            />
            {paymentError && (
              <p role="alert" className="mt-1.5 text-xs text-rose-600">
                {paymentError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EEEEEE] pt-4">
            <button
              type="button"
              onClick={() => setPayingCard(null)}
              className="h-9 rounded-lg border border-[#DDDDDD] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#F5F5F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#333333]"
            >
              Confirm payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Credit Card Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Credit Card"
        description="Track card utilization against the 30% target."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateCard} className="space-y-3.5">
          <div>
            <label
              htmlFor="new-card-name"
              className="block text-xs font-medium text-[#444444]"
            >
              Card Name
            </label>
            <input
              id="new-card-name"
              required
              placeholder="e.g. Axis Ace Credit Card"
              value={cardForm.name}
              onChange={(e) =>
                setCardForm({ ...cardForm, name: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-card-last4"
                className="block text-xs font-medium text-[#444444]"
              >
                Last 4 Digits
              </label>
              <input
                id="new-card-last4"
                required
                maxLength={4}
                inputMode="numeric"
                placeholder="4410"
                value={cardForm.last4}
                onChange={(e) =>
                  setCardForm({
                    ...cardForm,
                    last4: e.target.value.replace(/\D/g, "").slice(0, 4),
                  })
                }
                className="mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-card-dueday"
                className="block text-xs font-medium text-[#444444]"
              >
                Due Day (1–31)
              </label>
              <input
                id="new-card-dueday"
                required
                type="number"
                min={1}
                max={31}
                value={cardForm.dueDay}
                onChange={(e) =>
                  setCardForm({ ...cardForm, dueDay: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-card-limit"
                className="block text-xs font-medium text-[#444444]"
              >
                Credit Limit (INR)
              </label>
              <input
                id="new-card-limit"
                required
                inputMode="decimal"
                placeholder="100000"
                value={cardForm.creditLimit}
                onChange={(e) =>
                  setCardForm({ ...cardForm, creditLimit: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-card-outstanding"
                className="block text-xs font-medium text-[#444444]"
              >
                Outstanding (INR)
              </label>
              <input
                id="new-card-outstanding"
                required
                inputMode="decimal"
                placeholder="0"
                value={cardForm.outstanding}
                onChange={(e) =>
                  setCardForm({ ...cardForm, outstanding: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] tabular-nums"
              />
            </div>
          </div>

          {cardFormError && (
            <p role="alert" className="text-xs text-rose-600">
              {cardFormError}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-[#EEEEEE] pt-4">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="h-9 rounded-lg border border-[#DDDDDD] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#F5F5F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#333333]"
            >
              Add Card
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
