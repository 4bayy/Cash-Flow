import type { Metadata } from "next";
import SpendingReportsView from "@/components/reports/SpendingReportsView";

export const metadata: Metadata = {
  title: "Spending Reports",
  description:
    "Analyze monthly inflows, outflows, category breakdowns, and spending per bank account.",
};

export default function ReportsPage() {
  return <SpendingReportsView />;
}
