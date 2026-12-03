
"use client";

import { useState } from "react";

interface AddExpenseFormProps {
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    amount: string;
    date: string;
    category: string;
    bankAccount:string;
    tags: string[];
  }) => void;
}

const categories = [
  "Food & Dining",
  "Shopping",
  "Transport",
  "Entertainment",
  "Bills & Utilities",
  "Healthcare",
  "Education",
  "Others",
];
const bankAccounts =[
    "HDFC","SBI","ICICI"
]
const availableTags = [
  "#dinner",
  "#swiggy",
  "#groceries",
  "#bills",
  "#travel",
  "#shopping",
];

export default function AddExpenseForm({
  onClose,
  onSubmit,
}: AddExpenseFormProps) {
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    date: new Date().toLocaleDateString("en-CA"),
    category: "Food & Dining",
    bankAccount :"",
    tags: ["#dinner", "#swiggy"],
  });

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111]";

  const toggleTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((item) => item !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Title */}
      <div>
        <label className="text-xs font-medium text-[#444444]">
          Title
        </label>
        <input
          required
          placeholder="e.g. Swiggy - dinner"
          className={inputClass}
          value={formData.title}
          onChange={(e) =>
            setFormData({ ...formData, title: e.target.value })
          }
        />
      </div>

      {/* Amount and Date */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-[#444444]">
            Amount
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm">
              ₹
            </span>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              className={`${inputClass} pl-7`}
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[#444444]">
            Date
          </label>
          <input
            required
            type="date"
            className={inputClass}
            value={formData.date}
            onChange={(e) =>
              setFormData({ ...formData, date: e.target.value })
            }
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="text-xs font-medium text-[#444444]">
          Category
        </label>
        <select
          required
          className={inputClass}
          value={formData.category}
          onChange={(e) =>
            setFormData({ ...formData, category: e.target.value })
          }
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/*  Bank Account */}

      <div>
        <label className="text-xs font-medium text-[#444444]">
          Bank Accounts
        </label>
        <select
          required
          className={inputClass}
          value={formData.bankAccount}
          onChange={(e) =>
            setFormData({ ...formData, bankAccount: e.target.value })
          }
        >
          {bankAccounts.map((account) => (
            <option key={account} value={account}>
              {account}
            </option>
          ))}
        </select>
      </div>

      {/* Tags */}
      <div>
        <label className="text-xs font-medium text-[#444444]">
          Tags <span className="text-[#999999]">(optional)</span>
        </label>

        <div className="mt-2 flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const selected = formData.tags.includes(tag);

            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs transition ${
                  selected
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#DDDDDD] bg-white text-[#555555] hover:border-[#111111]"
                }`}
              >
                {tag}
                {selected && <span>×</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 border-t border-[#EEEEEE] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-lg border border-[#DDDDDD] px-4 text-xs font-medium hover:bg-[#F5F5F5]"
        >
          Cancel
        </button>

        <button
          type="submit"
          className="h-9 rounded-lg bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#333333]"
        >
          Add Expense
        </button>
      </div>
    </form>
  );
}
