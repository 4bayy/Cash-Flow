// AuthLayout.tsx
import type { ReactNode } from "react";
import { Landmark, PieChart, ShieldCheck, type LucideProps } from "lucide-react";
import type { ComponentType } from "react";

const FEATURES: { icon: ComponentType<LucideProps>; title: string; desc: string }[] = [
  { icon: Landmark, title: "Every account together", desc: "Keep all your bank accounts in one view." },
  { icon: PieChart, title: "Budgets that stick", desc: "Plan spending with a simple 60/30/20 split." },
  { icon: ShieldCheck, title: "Private by design", desc: "We never ask for banking passwords or OTPs." },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white font-sans text-[#111111]">
      {/* Brand panel — hidden on small screens */}
      <aside className="relative hidden w-[44%] max-w-[640px] shrink-0 flex-col justify-between overflow-hidden bg-[#111111] p-12 text-white lg:flex">
        <svg
          aria-hidden="true"
          width="520"
          height="520"
          viewBox="0 0 520 520"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.5"
          className="pointer-events-none absolute -bottom-[180px] -right-[180px]"
        >
          {[60, 120, 180, 240, 300, 360].map((r) => (
            <circle key={r} cx="260" cy="260" r={r} />
          ))}
        </svg>

        <div className="relative flex items-center gap-2.5 text-base font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[15px] font-bold text-[#111111]">
            E
          </span>
          Exp-Trackr
        </div>

        <div className="relative">
          <h1 className="max-w-[440px] text-[40px] font-semibold leading-[48px] tracking-[-0.03em]">
            All your money, in one quiet place.
          </h1>
          <ul className="mt-10 flex max-w-[420px] flex-col gap-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/30">
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <div className="text-[15px] font-semibold">{title}</div>
                  <div className="mt-0.5 text-sm text-[#A3A3A3]">{desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#A3A3A3]">© 2026 Exp-Trackr</p>
      </aside>

      {/* Form side */}
      <main className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}