// BankCard.tsx
"use client"
import { useEffect, useRef, useState } from "react";
import { MoreVertical, Pencil, Star, Trash2 } from "lucide-react";

export type BankCardVariant = "dark" | "light" | "grey";
export type AccountType = "Savings" | "Current" | "Salary";

export type BankAccount = {
  id: string;
  bankName: string;
  holderName: string;
  accountType: AccountType;
  maskedNumber: string; // e.g. "XXXX XXXX 4821"
  balance: number;
  connected?: boolean;
  isDefault?: boolean;
};

export type BankCardProps = {
  account: BankAccount;
  variant?: BankCardVariant;
  onSelect?: (id: string) => void;
  onEdit?: (id: string) => void;
  onSetDefault?: (id: string) => void;
  onRemove?: (id: string) => void;
  className?: string;
};

const VARIANTS: Record<
  BankCardVariant,
  {
    card: string;
    muted: string;
    logo: string;
    chip: string;
    network: string;
    pattern: string;
    focus: string;
  }
> = {
  dark: {
    card: "bg-[#111111] text-white border-[#111111]",
    muted: "text-[#A3A3A3]",
    logo: "border-white/30",
    chip: "bg-white/15 border-white/30",
    network: "border-[#A3A3A3]",
    pattern: "rgba(255,255,255,0.09)",
    focus: "focus-visible:ring-[#111111]",
  },
  light: {
    card: "bg-white text-[#111111] border-[#111111]",
    muted: "text-[#595959]",
    logo: "border-[#BDBDBD]",
    chip: "bg-[#F2F2F2] border-[#BDBDBD]",
    network: "border-[#595959]",
    pattern: "rgba(17,17,17,0.07)",
    focus: "focus-visible:ring-[#111111]",
  },
  grey: {
    card: "bg-[#EDEDED] text-[#111111] border-[#D4D4D4]",
    muted: "text-[#525252]",
    logo: "border-[#A3A3A3]",
    chip: "bg-[#111111]/10 border-[#A3A3A3]",
    network: "border-[#525252]",
    pattern: "rgba(17,17,17,0.09)",
    focus: "focus-visible:ring-[#111111]",
  },
};

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n);

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/* ---------- Decorative pattern ---------- */
function CardPattern({ variant, color }: { variant: BankCardVariant; color: string }) {
  return (
    <svg
      aria-hidden="true"
      width="260"
      height="260"
      viewBox="0 0 260 260"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      className="pointer-events-none absolute -right-[50px] -top-[50px]"
    >
      {variant === "dark" &&
        [30, 60, 90, 120].map((r) => <circle key={r} cx="130" cy="130" r={r} />)}
      {variant === "light" &&
        [40, 70, 100, 130, 160, 190, 220, 250].map((y) => (
          <path key={y} d={`M${260 - y} 0L260 ${y}`} />
        ))}
      {variant === "grey" &&
        [50, 100, 150].map((s) => (
          <rect
            key={s}
            x={130 - s / 2}
            y={130 - s / 2}
            width={s}
            height={s}
            transform="rotate(45 130 130)"
          />
        ))}
    </svg>
  );
}

/* ---------- Three-dot menu ---------- */
function CardMenu({
  accountId,
  bankName,
  isDefault,
  onEdit,
  onSetDefault,
  onRemove,
}: {
  accountId: string;
  bankName: string;
  isDefault?: boolean;
  onEdit?: (id: string) => void;
  onSetDefault?: (id: string) => void;
  onRemove?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-[#111111] transition-colors hover:bg-[#F2F2F2] focus-visible:bg-[#F2F2F2] focus-visible:outline-none";

  const run = (fn?: (id: string) => void) => () => {
    fn?.(accountId);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative -mr-2.5 -mt-2">
      <button
        type="button"
        aria-label={`Options for ${bankName}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        <MoreVertical size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <div
        role="menu"
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 top-11 z-20 w-40 origin-top-right rounded-xl border border-[#EAEAEA] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition duration-150 ${
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0"
        }`}
      >
        <button role="menuitem" type="button" className={item} onClick={run(onEdit)}>
          <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
          Edit
        </button>
        <button
          role="menuitem"
          type="button"
          disabled={isDefault}
          className={`${item} disabled:cursor-not-allowed disabled:text-[#737373] disabled:hover:bg-transparent`}
          onClick={run(onSetDefault)}
        >
          <Star size={16} strokeWidth={1.75} aria-hidden="true" />
          {isDefault ? "Default account" : "Set as Default"}
        </button>
        <button role="menuitem" type="button" className={item} onClick={run(onRemove)}>
          <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
          Remove
        </button>
      </div>
    </div>
  );
}

/* ---------- Bank card ---------- */
export default function BankCard({
  account,
  variant = "dark",
  onSelect,
  onEdit,
  onSetDefault,
  onRemove,
  className = "",
}: BankCardProps) {
  const v = VARIANTS[variant];
  const connected = account.connected ?? true;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${account.bankName}, ${account.accountType} account, balance ${formatINR(account.balance)}`}
      onClick={() => onSelect?.(account.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect?.(account.id);
        }
      }}
      className={`relative flex aspect-[1.7/1] w-full cursor-pointer flex-col justify-between rounded-[20px] border p-5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${v.card} ${v.focus} ${className}`}
    >
      {/* Texture (clipped separately so the menu can overflow) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]">
        <CardPattern variant={variant} color={v.pattern} />
      </div>

      {/* Top: logo, name, status, menu */}
      <div className="relative flex items-start justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            aria-hidden="true"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border text-xs font-bold ${v.logo}`}
          >
            {initials(account.bankName)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold leading-5">
              {account.bankName}
            </div>
            <div className={`mt-0.5 flex items-center gap-1.5 text-xs ${v.muted}`}>
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  connected ? "bg-current" : "border border-current"
                }`}
              />
              {connected ? "Connected" : "Disconnected"}
            </div>
          </div>
        </div>

        <CardMenu
          accountId={account.id}
          bankName={account.bankName}
          isDefault={account.isDefault}
          onEdit={onEdit}
          onSetDefault={onSetDefault}
          onRemove={onRemove}
        />
      </div>

      {/* Middle: chip, network mark, masked number */}
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className={`h-[26px] w-9 rounded-md border ${v.chip}`} />
          <div aria-hidden="true" className="flex">
            <span className={`h-[18px] w-[18px] rounded-full border-[1.5px] ${v.network}`} />
            <span className={`-ml-1.5 h-[18px] w-[18px] rounded-full border-[1.5px] ${v.network}`} />
          </div>
        </div>
        <div className="mt-2.5 text-[17px] font-medium tracking-[0.1em] tabular-nums">
          {account.maskedNumber}
        </div>
      </div>

      {/* Bottom: balance, holder, type */}
      <div className="relative flex items-end justify-between gap-3">
        <div>
          <div className={`text-xs ${v.muted}`}>Available balance</div>
          <div className="text-2xl font-bold leading-[30px] tracking-tight tabular-nums">
            {formatINR(account.balance)}
          </div>
        </div>
        <div className={`text-right text-xs leading-4 ${v.muted}`}>
          <div className="font-medium text-current">{account.holderName}</div>
          <div>{account.accountType}</div>
        </div>
      </div>
    </div>
  );
}