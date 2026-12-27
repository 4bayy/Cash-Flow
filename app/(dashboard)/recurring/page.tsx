"use client";

import { useEffect, useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Calendar, Plus } from "lucide-react";
import type { SerializedBankAccount } from "@/features/bank-account/types/bank-account.types";
import type { SerializedCreditCard } from "@/features/credit-card/types/credit-card.types";
import type { SerializedRecurringExpense } from "@/features/recurring-expense/types/recurring-expense.types";
import {
  computeRecurringMetrics,
} from "@/features/recurring-expense/services/recurring-planner";
import BudgetRuleCard from "@/components/recurring/BudgetRuleCard";
import CreditCardPanel from "@/components/recurring/CreditCardPanel";
import RecurringExpenseModal, {
  type RecurringFormPayload,
} from "@/components/recurring/RecurringExpenseModal";
import RecurringListCard from "@/components/recurring/RecurringListCard";

const STORAGE_INCOME_KEY = "exp-trackr:recurring-income:v1";
const STORAGE_ITEMS_KEY = "exp-trackr:recurring-items:v1";
const STORAGE_CARDS_KEY = "exp-trackr:credit-cards:v1";
const STORAGE_DONE_KEY = "exp-trackr:recurring-done:v1";
const DEMO_RECURRING_IDS = new Set([
  "rec_rent",
  "rec_electricity",
  "rec_mobile_internet",
  "rec_insurance",
  "rec_loan_emi",
  "rec_netflix",
  "rec_spotify",
  "rec_gym",
  "rec_mf_sip",
  "rec_rd",
]);
const DEMO_CREDIT_CARD_IDS = new Set(["cc_hdfc_4410", "cc_icici_8802"]);

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export default function RecurringExpensesPage() {
  const { user } = useUser();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [bankAccounts, setBankAccounts] =
    useState<SerializedBankAccount[]>([]);
  const [creditCards, setCreditCards] =
    useState<SerializedCreditCard[]>([]);
  const [items, setItems] =
    useState<SerializedRecurringExpense[]>([]);
  const [doneByMonth, setDoneByMonth] = useState<Record<string, string[]>>({});
  const [hydrated, setHydrated] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SerializedRecurringExpense | null>(null);

  useEffect(() => {
    try {
      const savedIncome = localStorage.getItem(STORAGE_INCOME_KEY);
      if (savedIncome) {
        const parsed = Number(savedIncome);
        if (Number.isFinite(parsed) && parsed >= 0) setMonthlyIncome(parsed);
      }

      const savedItems = localStorage.getItem(STORAGE_ITEMS_KEY);
      let hadDemoRecurringItems = false;
      if (savedItems) {
        const parsed = JSON.parse(savedItems) as SerializedRecurringExpense[];
        if (Array.isArray(parsed)) {
          hadDemoRecurringItems = parsed.some((item) =>
            DEMO_RECURRING_IDS.has(item.id),
          );
          setItems(parsed.filter((item) => !DEMO_RECURRING_IDS.has(item.id)));
        }
      }

      const savedCards = localStorage.getItem(STORAGE_CARDS_KEY);
      if (savedCards) {
        const parsed = JSON.parse(savedCards) as SerializedCreditCard[];
        if (Array.isArray(parsed)) {
          hadDemoRecurringItems ||= parsed.some((card) =>
            DEMO_CREDIT_CARD_IDS.has(card.id),
          );
          setCreditCards(
            parsed.filter((card) => !DEMO_CREDIT_CARD_IDS.has(card.id)),
          );
        }
      }
      if (savedIncome === "45000" && hadDemoRecurringItems) {
        setMonthlyIncome(0);
      }

      const savedDone = localStorage.getItem(STORAGE_DONE_KEY);
      if (savedDone) {
        const parsed = JSON.parse(savedDone) as Record<string, string[]>;
        if (parsed && typeof parsed === "object") {
          setDoneByMonth(
            Object.fromEntries(
              Object.entries(parsed).map(([month, ids]) => [
                month,
                Array.isArray(ids)
                  ? ids.filter((id) => !DEMO_RECURRING_IDS.has(id))
                  : [],
              ]),
            ),
          );
        }
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }

    // If a dev userId is configured, hydrate live records from the backend APIs.
    const devUserId =
      typeof window !== "undefined"
        ? localStorage.getItem("exp_trackr_user_id")
        : null;
    if (devUserId) {
      const headers = { "x-user-id": devUserId };
      Promise.all([
        fetch("/api/v1/recurring-expenses", { headers }).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch("/api/v1/credit-cards", { headers }).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch("/api/v1/bankaccounts", { headers }).then((r) =>
          r.ok ? r.json() : null,
        ),
      ])
        .then(([recJson, cardJson, bankJson]) => {
          if (recJson?.success && Array.isArray(recJson.data) && recJson.data.length > 0) {
            setItems(recJson.data);
          }
          if (cardJson?.success && Array.isArray(cardJson.data) && cardJson.data.length > 0) {
            setCreditCards(cardJson.data);
          }
          if (bankJson?.success && Array.isArray(bankJson.data) && bankJson.data.length > 0) {
            setBankAccounts(bankJson.data);
          }
        })
        .catch(() => {
          // Keep locally saved records if the backend is unavailable.
        });
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_INCOME_KEY, String(monthlyIncome));
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
      localStorage.setItem(STORAGE_CARDS_KEY, JSON.stringify(creditCards));
      localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(doneByMonth));
    } catch {
      // Ignore quota errors.
    }
  }, [hydrated, monthlyIncome, items, creditCards, doneByMonth]);

  const doneIds = useMemo(
    () => new Set(doneByMonth[selectedMonth] ?? []),
    [doneByMonth, selectedMonth],
  );

  const metrics = useMemo(
    () => computeRecurringMetrics(items, doneIds, monthlyIncome),
    [items, doneIds, monthlyIncome],
  );

  const handleToggleDone = (id: string) => {
    setDoneByMonth((prev) => {
      const current = new Set(prev[selectedMonth] ?? []);
      if (current.has(id)) current.delete(id);
      else current.add(id);
      return { ...prev, [selectedMonth]: Array.from(current) };
    });
  };

  const handleSaveRecurring = async (payload: RecurringFormPayload) => {
    const devUserId = localStorage.getItem("exp_trackr_user_id");
    const matchedBank = bankAccounts.find(
      (b) => b.id === payload.bankAccountId,
    );
    const matchedCard = creditCards.find((c) => c.id === payload.creditCardId);
    const now = new Date();
    const startMonthDate = new Date(`${payload.startMonth}-01T00:00:00.000Z`);

    if (editing) {
      if (devUserId) {
        try {
          const res = await fetch(`/api/v1/recurring-expenses/${editing.id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "x-user-id": devUserId,
            },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const json = await res.json();
            if (json?.success && json.data) {
              setItems((prev) =>
                prev.map((row) => (row.id === editing.id ? json.data : row)),
              );
              setModalOpen(false);
              setEditing(null);
              return;
            }
          }
        } catch {
          // Fall back to local update.
        }
      }

      setItems((prev) =>
        prev.map((row) =>
          row.id === editing.id
            ? {
                ...row,
                name: payload.name,
                amount: payload.amount,
                bucket: payload.bucket,
                dueDay: payload.dueDay,
                paymentMethod: payload.paymentMethod,
                bankAccountId: payload.bankAccountId,
                creditCardId: payload.creditCardId,
                startMonth: startMonthDate,
                updatedAt: now,
                bankAccount: matchedBank
                  ? {
                      id: matchedBank.id,
                      bankName: matchedBank.bankName,
                      nickname: matchedBank.nickname,
                      last4: matchedBank.last4,
                    }
                  : null,
                creditCard: matchedCard
                  ? {
                      id: matchedCard.id,
                      name: matchedCard.name,
                      last4: matchedCard.last4,
                    }
                  : null,
              }
            : row,
        ),
      );
    } else {
      if (devUserId) {
        try {
          const res = await fetch("/api/v1/recurring-expenses", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-user-id": devUserId,
            },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const json = await res.json();
            if (json?.success && json.data) {
              setItems((prev) => [...prev, json.data]);
              setModalOpen(false);
              return;
            }
          }
        } catch {
          // Fall back to local create.
        }
      }

      const newId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? `rec_${crypto.randomUUID()}`
          : `rec_${Date.now()}`;

      const created: SerializedRecurringExpense = {
        id: newId,
        userId: user?.id ?? devUserId ?? "",
        name: payload.name,
        amount: payload.amount,
        bucket: payload.bucket,
        dueDay: payload.dueDay,
        paymentMethod: payload.paymentMethod,
        bankAccountId: payload.bankAccountId,
        creditCardId: payload.creditCardId,
        categoryId: null,
        isActive: true,
        startMonth: startMonthDate,
        createdAt: now,
        updatedAt: now,
        bankAccount: matchedBank
          ? {
              id: matchedBank.id,
              bankName: matchedBank.bankName,
              nickname: matchedBank.nickname,
              last4: matchedBank.last4,
            }
          : null,
        creditCard: matchedCard
          ? {
              id: matchedCard.id,
              name: matchedCard.name,
              last4: matchedCard.last4,
            }
          : null,
        category: null,
      };
      setItems((prev) => [...prev, created]);
    }

    setModalOpen(false);
    setEditing(null);
  };

  const handleDeleteRecurring = async (id: string) => {
    const devUserId = localStorage.getItem("exp_trackr_user_id");
    if (devUserId) {
      fetch(`/api/v1/recurring-expenses/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": devUserId },
      }).catch(() => {});
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateCardOutstanding = async (
    cardId: string,
    nextOutstanding: string,
  ) => {
    const devUserId = localStorage.getItem("exp_trackr_user_id");
    if (devUserId) {
      fetch(`/api/v1/credit-cards/${cardId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": devUserId,
        },
        body: JSON.stringify({ outstanding: nextOutstanding }),
      }).catch(() => {});
    }

    setCreditCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? { ...card, outstanding: nextOutstanding, updatedAt: new Date() }
          : card,
      ),
    );
  };

  const handleAddCard = async (input: {
    name: string;
    last4: string;
    creditLimit: string;
    outstanding: string;
    dueDay: number;
  }) => {
    const devUserId = localStorage.getItem("exp_trackr_user_id");
    if (devUserId) {
      try {
        const res = await fetch("/api/v1/credit-cards", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": devUserId,
          },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.success && json.data) {
            setCreditCards((prev) => [...prev, json.data]);
            return;
          }
        }
      } catch {
        // Fall back to local create.
      }
    }

    const now = new Date();
    setCreditCards((prev) => [
      ...prev,
      {
        id: `cc_${Date.now()}`,
        name: input.name,
        last4: input.last4,
        creditLimit: input.creditLimit,
        outstanding: input.outstanding,
        dueDay: input.dueDay,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  };

  return (
    <main className="min-h-screen bg-[#FAFAFA] p-5 md:p-7">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Recurring Expenses
            </h1>
            <p className="mt-1 text-xs text-[#666666] sm:text-sm">
              Plan your monthly commitments against the 50/30/20 rule.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-medium text-[#111111] transition hover:bg-[#F5F5F5]">
              <Calendar className="h-3.5 w-3.5 text-[#444444]" aria-hidden="true" />
              <span>{formatMonthLabel(selectedMonth)}</span>
              <input
                type="month"
                aria-label="Select planner month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white transition hover:bg-[#2A2A2A]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Recurring Expense
            </button>
          </div>
        </header>

        {/* 50/30/20 Budget Planner */}
        <BudgetRuleCard
          metrics={metrics}
          onIncomeChange={setMonthlyIncome}
        />

        {/* 2-Column Main Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
          <RecurringListCard
            items={items}
            doneIds={doneIds}
            onToggleDone={handleToggleDone}
            onEdit={(item) => {
              setEditing(item);
              setModalOpen(true);
            }}
            onDelete={handleDeleteRecurring}
          />

          <CreditCardPanel
            cards={creditCards}
            recurringItems={items}
            onUpdateOutstanding={handleUpdateCardOutstanding}
            onAddCard={handleAddCard}
          />
        </div>
      </div>

      <RecurringExpenseModal
        isOpen={modalOpen}
        editing={editing}
        defaultMonth={selectedMonth}
        bankAccounts={bankAccounts}
        creditCards={creditCards}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSaveRecurring}
      />
    </main>
  );
}
