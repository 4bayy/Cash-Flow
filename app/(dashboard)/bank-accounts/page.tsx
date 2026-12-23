import {
    Wallet,
    Landmark,
    TrendingUp,
} from "lucide-react";
import Card from "@/components/common/Card";
import { accounts } from "@/data/bank";
import BankAccountsGrid from "@/components/bank/BankAccountsGrid";
import BankAccountHeader from "@/components/bank/BankAccountHeader";

const monthlyInflow = 45000;
const formatINR = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
    }).format(amount);

const bankSummary = [
        {
            title: "Total Balance",
            value: formatINR(accounts.reduce((total, account) => total + account.balance, 0)),
            description: "Across all connected accounts",
            icon: <Wallet size={18} aria-hidden="true" />,
        },
        {
            title: "Connected Accounts",
            value: `${String(accounts.length).padStart(2, "0")} Accounts`,
            description: "Active bank accounts",
            icon: <Landmark size={18} aria-hidden="true" />,
        },
        {
            title: "This Month's Inflow",
            value: formatINR(monthlyInflow),
            description: "Money received this month",
            icon: <TrendingUp size={18} aria-hidden="true" />,
        }
    ];
export default function BankAccountsPage() {
    return (
        <main className="min-h-screen  bg-white p-5 md:p-7">
            { /* Header */}
            <BankAccountHeader />
            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {bankSummary.map((summary) => (
                    <Card key={summary.title} {...summary} />
                ))}
            </div>
            <div>
                <BankAccountsGrid
                    accounts={accounts}
                    monthlyInflow={monthlyInflow}
                />
            </div>
        </main>
    );
}
