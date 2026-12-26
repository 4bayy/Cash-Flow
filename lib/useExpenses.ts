"use client";

import { useCallback, useEffect, useState } from "react";
import type { Expense, ExpenseInput } from "./types";

const STORAGE_KEY = "expense-tracker:v1";
const DEMO_IDS_KEY = "expense-tracker:demo-expense-ids:v1";
const LEGACY_DEMO_EXPENSES = new Set([
  JSON.stringify(["House Rent", 18500, "Housing", "Monthly apartment rent"]),
  JSON.stringify(["BigBasket Groceries", 2480, "Food", "Weekly pantry & fresh produce"]),
  JSON.stringify(["BESCOM Electricity", 1940, "Utilities", "Home electricity bill"]),
  JSON.stringify(["Uber Airport Ride", 860, "Transport", "Terminal 2 drop"]),
  JSON.stringify(["Amazon Keyboard & Stand", 4299, "Shopping", "Home desk setup"]),
  JSON.stringify(["Swiggy Dinner", 645, "Food", "Biryani & dessert"]),
  JSON.stringify(["Apollo Pharmacy", 790, "Health", "Vitamins & prescription"]),
  JSON.stringify(["BookMyShow IMAX", 1120, "Entertainment", "Weekend movie tickets"]),
]);

function isLegacyDemoExpense(expense: Expense): boolean {
  return LEGACY_DEMO_EXPENSES.has(
    JSON.stringify([
      expense.title,
      expense.amount,
      expense.category,
      expense.note ?? null,
    ]),
  );
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * CRUD hook backed by localStorage.
 * `loaded` is false until the first client-side read, which avoids
 * a hydration mismatch between server and client renders.
 */
export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Read
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setExpenses(JSON.parse(raw) as Expense[]);
    } catch {
      // ignore corrupt or unavailable storage
    }
    setLoaded(true);
  }, []);

  // Persist
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      // ignore quota / private-mode errors
    }
  }, [expenses, loaded]);

  // Create
  const addExpense = useCallback((input: ExpenseInput) => {
    setExpenses((prev) => [{ ...input, id: newId() }, ...prev]);
  }, []);

  const clearDemoExpenses = useCallback(() => {
    let demoIds: string[] = [];
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(DEMO_IDS_KEY) ?? "[]",
      );
      if (Array.isArray(parsed)) {
        demoIds = parsed.filter((id): id is string => typeof id === "string");
      }
    } catch {
      // Keep cleaning known legacy demo records when the marker is malformed.
    }
    const demoIdSet = new Set(demoIds);
    setExpenses((prev) =>
      prev.filter(
        (expense) =>
          !demoIdSet.has(expense.id) && !isLegacyDemoExpense(expense),
      ),
    );
    localStorage.removeItem(DEMO_IDS_KEY);
  }, []);

  // Update
  const updateExpense = useCallback((id: string, input: ExpenseInput) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...input, id } : e))
    );
  }, []);

  // Delete
  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearAll = useCallback(() => setExpenses([]), []);

  return {
    expenses,
    loaded,
    addExpense,
    clearDemoExpenses,
    updateExpense,
    deleteExpense,
    clearAll,
  };
}
