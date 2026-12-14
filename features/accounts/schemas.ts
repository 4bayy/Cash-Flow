import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";

export const idSchema = z.string().trim().min(1).max(128);

export const openingBalanceSchema = z
  .union([z.number().finite().nonnegative(), z.string().trim()])
  .transform((value) => String(value).trim())
  .refine((value) => /^\d{1,12}(?:\.\d{1,2})?$/.test(value), {
    message: "Must be a non-negative amount with at most two decimal places",
  });

export const createBankAccountSchema = z
  .object({
    // TEMP: replace request-body userId with the authenticated server session.
    userId: idSchema,
    bankName: z.string().trim().min(1).max(100),
    holderName: z.string().trim().min(1).max(100),
    type: z.enum(["SAVINGS", "CURRENT", "SALARY"]),
    last4: z.string().trim().regex(/^\d{4}$/, "Must contain exactly four digits"),
    ifsc: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Must be a valid IFSC code"),
    nickname: z
      .string()
      .trim()
      .max(100)
      .transform((value) => (value.length === 0 ? null : value))
      .nullable()
      .optional(),
    openingBalance: openingBalanceSchema.default("0"),
    isDefault: z.boolean().default(false),
  })
  .strict();

export const deleteBankAccountBodySchema = z
  .object({
    // TEMP: replace with authenticated server session once auth provider is chosen.
    userId: idSchema,
  })
  .strict();

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;

export const BANK_ACCOUNT_SELECT = {
  id: true,
  bankName: true,
  holderName: true,
  type: true,
  last4: true,
  ifsc: true,
  nickname: true,
  openingBalance: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BankAccountSelect;

export type SelectedBankAccount = Prisma.BankAccountGetPayload<{
  select: typeof BANK_ACCOUNT_SELECT;
}>;

export type SerializedBankAccount = Omit<SelectedBankAccount, "openingBalance"> & {
  openingBalance: string;
};

export function serializeBankAccount(
  account: SelectedBankAccount,
): SerializedBankAccount {
  return {
    ...account,
    openingBalance: account.openingBalance.toString(),
  };
}

export function requireDevAuthGuard(): NextResponse | null {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Authentication is not configured for bank accounts" },
      { status: 503 },
    );
  }
  return null;
}

export function getDatabaseErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const code =
    "code" in error && typeof error.code === "string" ? error.code : undefined;

  if ("meta" in error && typeof error.meta === "object" && error.meta !== null) {
    const meta = error.meta;
    if ("code" in meta && meta.code === "23505") return meta.code;
  }
  return code;
}
