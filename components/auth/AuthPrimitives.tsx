"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, type LucideIcon } from "lucide-react";
import Link from "next/link";

type AuthInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "className" | "id" | "type"
> & {
  id: string;
  label?: string;
  icon: LucideIcon;
  type?: "email" | "text" | "password";
  rightSlot?: ReactNode;
};

export function AuthInput({
  id,
  label,
  icon: Icon,
  type = "text",
  rightSlot,
  ...inputProps
}: AuthInputProps) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="block text-[13px] font-medium leading-4 text-[#202020]"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <Icon
          size={16}
          strokeWidth={1.7}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777777]"
        />
        <input
          {...inputProps}
          id={id}
          type={type}
          className="h-11 w-full rounded-md border border-[#d9d9d9] bg-white pl-10 pr-10 text-sm text-[#151515] outline-none transition placeholder:text-[#999999] hover:border-[#b8b8b8] focus:border-[#222222] focus:ring-2 focus:ring-black/10 disabled:cursor-not-allowed disabled:bg-[#f7f7f7]"
        />
        {rightSlot}
      </div>
    </div>
  );
}

export function PasswordInput({
  id,
  label = "Password",
  placeholder = "Enter your password",
  value,
  onChange,
  autoComplete = "current-password",
  required = true,
}: {
  id: string;
  label?: string;
  placeholder?: string;
  value: string;
  onChange: ComponentPropsWithoutRef<"input">["onChange"];
  autoComplete?: string;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <AuthInput
      id={id}
      label={label}
      icon={LockKeyhole}
      type={visible ? "text" : "password"}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      required={required}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-[#777777] transition hover:bg-[#f3f3f3] hover:text-[#222222] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black"
        >
          {visible ? (
            <EyeOff size={16} aria-hidden="true" />
          ) : (
            <Eye size={16} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

export function GoogleAuthButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[#bdbdbd] bg-white text-sm font-medium text-[#181818] transition hover:bg-[#f7f7f7] disabled:cursor-wait disabled:opacity-60"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[17px] w-[17px]">
        <path
          fill="#4285F4"
          d="M21.35 12.23c0-.72-.06-1.42-.18-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.26Z"
        />
        <path
          fill="#34A853"
          d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.54 0-4.69-1.72-5.46-4.04H3.29v2.53A9.74 9.74 0 0 0 12 21.75Z"
        />
        <path
          fill="#FBBC05"
          d="M6.54 13.83a5.85 5.85 0 0 1 0-3.66V7.64H3.29a9.75 9.75 0 0 0 0 8.72l3.25-2.53Z"
        />
        <path
          fill="#EA4335"
          d="M12 6.13c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.21 14.63 2.25 12 2.25a9.74 9.74 0 0 0-8.71 5.39l3.25 2.53c.77-2.32 2.92-4.04 5.46-4.04Z"
        />
      </svg>
      Continue with Google
    </button>
  );
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-[11px] text-[#8a8a8a]">
      <span className="h-px flex-1 bg-[#e8e8e8]" />
      or
      <span className="h-px flex-1 bg-[#e8e8e8]" />
    </div>
  );
}

export function AuthFooter({
  prompt,
  linkText,
  href,
}: {
  prompt: string;
  linkText: string;
  href: string;
}) {
  return (
    <p className="text-center text-[13px] text-[#777777]">
      {prompt}{" "}
      <Link
        href={href}
        className="font-semibold text-[#111111] underline-offset-4 hover:underline"
      >
        {linkText}
      </Link>
    </p>
  );
}

export function AuthError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {message}
    </p>
  );
}

export function getClerkErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "errors" in error) {
    const errors = error.errors;
    if (Array.isArray(errors) && errors.length > 0) {
      const firstError: unknown = errors[0];
      if (typeof firstError === "object" && firstError !== null) {
        if ("longMessage" in firstError && typeof firstError.longMessage === "string") {
          return firstError.longMessage;
        }
        if ("message" in firstError && typeof firstError.message === "string") {
          return firstError.message;
        }
      }
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "We couldn’t complete that request. Please try again.";
}
