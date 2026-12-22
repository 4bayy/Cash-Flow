
// Sidebar.tsx
import { act, useState, type ComponentType, type MouseEvent } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Repeat,
  Tag,
  Landmark,
  BarChart3,
  Settings,
  type LucideProps,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<LucideProps>;
};

export type SidebarUser = {
  name: string;
  subtitle?: string;
};

export type SidebarProps = {
  activeId?: string;
  collapsed?: boolean;
  user?: SidebarUser;
  onNavigate?: (id: string, href: string) => void;
  className?: string;
};

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/", icon: LayoutDashboard },
  { id: "bank-accounts", label: "Bank Accounts", href: "/bank-accounts", icon: Landmark },
  { id: "recurring", label: "Recurring Expenses", href: "/recurring", icon: Repeat },
  // { id: "budgets", label: "Budgets", href: "/budgets", icon: PieChart },
//   { id: "transactions", label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
//   { id: "categories", label: "Categories", href: "/categories", icon: Tag },
  { id: "reports", label: "Reports", href: "/reports", icon: BarChart3 },
  { id: "settings", label: "Settings", href: "/settings", icon: Settings },
];

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

    
export default function Sidebar({
  collapsed = false,
  user = { name: "Abhay Krishna", subtitle: "Personal account" },
  onNavigate,
  className = "",
}: SidebarProps) {

    const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className={`flex h-full shrink-0 flex-col border-r border-[#EAEAEA] bg-white px-4 py-6 transition-[width] duration-200 ${
        collapsed ? "w-[72px]" : "w-60"
      } ${className}`}
    >
      {/* Logo */}
      <div
        className={`flex items-center gap-2.5 pb-6 ${
          collapsed ? "justify-center" : "px-2"
        }`}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#111111] text-[15px] font-bold text-white">
          E
        </div>
        {!collapsed && (
          <span className="text-base font-semibold text-[#111111]">
            CashFlow
          </span>
        )}
      </div>

      {/* Navigation */}
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          console.log(active)

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={(e) => onNavigate?.(item.id, item.href)}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={`flex h-10 items-center gap-3 rounded-[10px] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 ${
                  collapsed ? "justify-center px-0" : "px-3"
                } ${
                    active
                    ? "bg-[#111111] text-white"
                    : "text-[#595959] hover:bg-[#F2F2F2] hover:text-[#111111]"
                }`}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Profile */}
      <div
        className={`mt-auto flex items-center gap-2.5 border-t border-[#EAEAEA] pt-4 ${
          collapsed ? "justify-center" : "px-2"
        }`}
      >
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[13px] font-semibold text-white"
        >
          {getInitials(user.name)}
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#111111]">
              {user.name}
            </div>
            {user.subtitle && (
              <div className="truncate text-xs text-[#737373]">
                {user.subtitle}
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}