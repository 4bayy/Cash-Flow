
"use client";

import { useState } from "react";

interface AddBankAccountFormProps {
  onClose: () => void;
  onSubmit: (data: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    balance: string;
  }) => void;
}

type AccountType = "SAVINGS" | "CURRENT" | "SALARY";

export default function AddBankAccountForm({
  onClose,
  onSubmit,
}: AddBankAccountFormProps) {
  const [formData, setFormData] = useState({
    bankName: "",
    accountName: "",
    accountType: "SAVINGS" as AccountType,
    accountNumber: "",
    balance: "",
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-[#E5E5E5] px-3 text-sm outline-none focus:border-[#111111]";
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-xs font-medium text-[#444444]">
          Bank Name
        </label>
        <input
          required
          placeholder="e.g. HDFC Bank"
          className={inputClass}
          value={formData.bankName}
          onChange={(e) =>
            setFormData({ ...formData, bankName: e.target.value })
          }
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#444444]">
          Account Holder Name
        </label>
        <input
          required
          placeholder="Enter account holder name"
          className={inputClass}
          value={formData.accountName}
          onChange={(e) =>
            setFormData({ ...formData, accountName: e.target.value })
          }
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#444444]">
          Account Number
        </label>
        <input
          required
          placeholder="Enter account number"
          className={inputClass}
          value={formData.accountNumber}
          onChange={(e) =>
            setFormData({ ...formData, accountNumber: e.target.value })
          }
        />
      </div>

         <div>
        <label className="text-xs font-medium text-[#444444]">
          Account Type
        </label>
        <select
          required
          className={inputClass}
          value={formData.accountType}
          onChange={(e) =>
            setFormData({
              ...formData,
              accountType: e.target.value as AccountType,
            })
          }
        >
          <option value="SAVINGS">Savings Account</option>
          <option value="CURRENT">Current Account</option>
          <option value="SALARY">Salary Account</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-[#444444]">
          Opening Balance
        </label>
        <input
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="₹ 0.00"
          className={inputClass}
          value={formData.balance}
          onChange={(e) =>
            setFormData({ ...formData, balance: e.target.value })
          }
        />
      </div>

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
          Add Account
        </button>
      </div>
    </form>
  );
}
