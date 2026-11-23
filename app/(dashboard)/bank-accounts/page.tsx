
import Link from "next/link";
import {
    Wallet,
    Landmark,
    TrendingUp,
    Plus,
} from "lucide-react";
import Card from "@/components/common/Card";
import BankCard from "@/components/bank/BankCard";
import { accounts } from "@/data/bank";
import BankAccountsGrid from "@/components/bank/BankAccountsGrid";
import BankAccountHeader from "@/components/bank/BankAccountHeader";

export default function BankAccountsPage() {
    return (
        <main className="min-h-screen bg-white p-5 md:p-7">
            

            { /* Header */ }
            <BankAccountHeader/>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Card
                    title="Total Balance"
                    value="₹1,24,500.00"
                    description="Across all connected accounts"
                    icon={<Wallet size={18} aria-hidden="true" />}
                />

                <Card
                    title="Connected Accounts"
                    value="03 Accounts"
                    description="Active bank accounts"
                    icon={<Landmark size={18} aria-hidden="true" />}
                />

                <Card
                    title="This Month's Inflow"
                    value="₹45,000.00"
                    description="Money received this month"
                    icon={<TrendingUp size={18} aria-hidden="true" />}
                />
            </div>
            <div>
                <BankAccountsGrid accounts={accounts} monthlyInflow={45000} />
            </div>
        </main>
    );
}
