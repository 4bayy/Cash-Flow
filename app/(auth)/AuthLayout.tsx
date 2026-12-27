import type { ReactNode } from "react";
import {
  Landmark,
  PieChart,
  ShieldCheck,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

const FEATURES: {
  icon: ComponentType<LucideProps>;
  title: string;
  description: string;
}[] = [
  {
    icon: Landmark,
    title: "Every account together",
    description: "Keep all your bank accounts in one view.",
  },
  {
    icon: PieChart,
    title: "Budgets that stick",
    description: "Plan spending with a simple 60/30/10 split.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    description: "We never ask for banking passwords or OTPs.",
  },
];

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 text-sm font-semibold tracking-[-0.01em] text-white">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-sm font-bold text-[#111111]">
        E
      </span>
      Exp-Trackr
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] bg-white text-[#111111]">
      <aside className="relative hidden w-[35%] shrink-0 flex-col justify-between overflow-hidden bg-[#111111] px-7 py-9 text-white md:flex lg:w-[43%] lg:px-[11.2%] lg:py-10">
        <svg
          aria-hidden="true"
          viewBox="0 0 520 520"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.25"
          className="pointer-events-none absolute -bottom-[220px] -right-[178px] h-[520px] w-[520px]"
        >
          {[60, 120, 180, 240, 300, 360].map((radius) => (
            <circle key={radius} cx="260" cy="260" r={radius} />
          ))}
        </svg>

        <div className="relative">
          <BrandMark />
        </div>

        <div className="relative">
          <h1 className="max-w-[440px] text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.13] tracking-[-0.035em]">
            All your money, in one quiet place.
          </h1>
          <ul className="mt-8 flex max-w-[440px] flex-col gap-5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 text-white/90">
                  <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-semibold leading-5">{title}</p>
                  <p className="mt-0.5 text-[13px] leading-5 text-white/60">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/55">© 2026 Exp-Trackr</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:justify-center">
        <header className="flex h-[72px] items-center bg-[#111111] px-6 md:hidden">
          <BrandMark />
        </header>
        <main className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 md:px-12 md:py-12">
          <div className="w-full max-w-[416px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
