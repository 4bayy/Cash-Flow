import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";
import { nonNegativeDecimalSchema } from "@/features/shared/validation";

const last4Schema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Must contain exactly four digits");

const ifscSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Must be a valid IFSC code");

const nicknameSchema = z
  .string()
  .trim()
  .max(100)
  .transform((value) => (value.length === 0 ? null : value))
  .nullable()
  .optional();

export const createBankAccountSchema = z
  .object({
    bankName: z.string().trim().min(1, "Bank name is required").max(100),
    holderName: z.string().trim().min(1, "Holder name is required").max(100),
    type: z.enum(["SAVINGS", "CURRENT", "SALARY"]),
    last4: last4Schema,
    ifsc: ifscSchema,
    nickname: nicknameSchema,
    openingBalance: nonNegativeDecimalSchema.default("0"),
    isDefault: z.boolean().default(false),
  })
  .strict();

export const updateBankAccountSchema = z
  .object({
    bankName: z.string().trim().min(1).max(100).optional(),
    holderName: z.string().trim().min(1).max(100).optional(),
    type: z.enum(["SAVINGS", "CURRENT", "SALARY"]).optional(),
    last4: last4Schema.optional(),
    ifsc: ifscSchema.optional(),
    nickname: nicknameSchema,
    openingBalance: nonNegativeDecimalSchema.optional(),
    isDefault: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "At least one field must be provided for update",
  });

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;
export type UpdateBankAccountInput = z.infer<typeof updateBankAccountSchema>;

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
  archivedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BankAccountSelect;

export type SelectedBankAccount = Prisma.BankAccountGetPayload<{
  select: typeof BANK_ACCOUNT_SELECT;
}>;

export type SerializedBankAccount = Omit<
  SelectedBankAccount,
  "openingBalance"
> & {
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
