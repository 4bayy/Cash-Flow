// BankAccountsGrid.tsx
"use client"
import { Wallet, Landmark, ArrowDownLeft } from "lucide-react";
import BankCard, { type BankAccount, type BankCardVariant } from "./BankCard";
import Card from "@/components/common/Card";


const VARIANT_CYCLE: BankCardVariant[] = ["dark", "light", "grey"];

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);

type Props = {
  accounts: BankAccount[];
  monthlyInflow: number;
  onSelect?: (id: string) => void;
  onEdit?: (id: string) => void;
  onSetDefault?: (id: string) => void;
};

export default function BankAccountsGrid({
  accounts,
  monthlyInflow,
  onSelect,
  onEdit,
  onSetDefault,
}: Props) {
  const total = accounts.reduce((sum, a) => sum + a.balance, 0);
    const onRemove = (id :string) => {
        console.log(" Remove bank accont clicked" , id);
        console.log(accounts );
    }


  return (
    <>
      <div className="mb-4 mt-8 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-[#111111]">Your Accounts</h2>
        <span className="text-sm text-[#737373]">{accounts.length} accounts</span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {accounts.map((account, i) => (
          <BankCard
            key={account.id}
            account={account}
            variant={VARIANT_CYCLE[i % VARIANT_CYCLE.length]}
            onSelect={onSelect}
            onEdit={onEdit}
            onSetDefault={onSetDefault}
            onRemove={onRemove}
          />
        ))}
      </div>
    </>
  );
}