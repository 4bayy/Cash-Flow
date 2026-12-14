import type { ReactNode } from "react";

interface CardProps {
  title: ReactNode;
  value: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export default function Card({
  title,
  value,
  description,
  icon,
  className = "",
  children,
}: CardProps) {
  return (
    <section className={`rounded-xl border border-slate-100 bg-white p-4 shadow-sm ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-slate-500">{title}</h3>
          <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
          {description && (
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          )}
        </div>

        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            {icon}
          </div>
        )}
      </div>

      {children}
    </section>
  );
}