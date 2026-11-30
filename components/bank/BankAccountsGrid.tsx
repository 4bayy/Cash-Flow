// BankAccountsGrid.tsx
"use client"
import { useState } from "react";
import BankCard, { type BankAccount, type BankCardVariant } from "./BankCard";

const VARIANT_CYCLE: BankCardVariant[] = ["dark", "light", "grey"];

type Props = {
  accounts: BankAccount[];
  monthlyInflow: number;
  onSelect?: (id: string) => void;
  onEdit?: (id: string) => void;
  onSetDefault?: (id: string) => void;
  onRemove?: (id: string) => void;
};

export default function BankAccountsGrid({
  accounts,
  monthlyInflow,
  onSelect,
  onEdit,
  onSetDefault,
  onRemove,
}: Props) {
  
  const [visibleAccounts, setVisibleAccounts] = useState(accounts);

  const handleRemove = (id: string) => {
    setVisibleAccounts((currentAccounts) =>
      currentAccounts.filter((account) => account.id !== id),
    );
    onRemove?.(id);
  };


  return (
    <>
      <div className="mb-4 mt-8 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-[#111111]">Your Accounts</h2>
        <span className="text-sm text-[#737373]">{visibleAccounts.length} accounts</span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visibleAccounts.map((account, i) => (
          <BankCard
            key={account.id}
            account={account}
            variant={VARIANT_CYCLE[i % VARIANT_CYCLE.length]}
            onSelect={onSelect}
            onEdit={onEdit}
            onSetDefault={onSetDefault}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </>
  );
}