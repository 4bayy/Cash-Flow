import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";
import {
  idSchema,
  monthOrDateStringSchema,
  positiveDecimalSchema,
} from "@/features/shared/validation";

export const bucketSchema = z.enum(["NEED", "WANT", "SAVE"]);
export const paymentMethodSchema = z.enum(["UPI", "CASH", "BANK", "CREDIT_CARD"]);

export const createRecurringExpenseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  amount: positiveDecimalSchema,
  bucket: bucketSchema,
  dueDay: z.coerce.number().int().min(1).max(31),
  paymentMethod: paymentMethodSchema,
  bankAccountId: idSchema.nullable().optional(),
  creditCardId: idSchema.nullable().optional(),
  categoryId: idSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  startMonth: monthOrDateStringSchema,
});

export const updateRecurringExpenseSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    amount: positiveDecimalSchema.optional(),
    bucket: bucketSchema.optional(),
    dueDay: z.coerce.number().int().min(1).max(31).optional(),
    paymentMethod: paymentMethodSchema.optional(),
    bankAccountId: idSchema.nullable().optional(),
    creditCardId: idSchema.nullable().optional(),
    categoryId: idSchema.nullable().optional(),
    isActive: z.boolean().optional(),
    startMonth: monthOrDateStringSchema.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "At least one field must be provided for update",
  });

export const updateRecurringStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateRecurringExpenseInput = z.infer<
  typeof createRecurringExpenseSchema
>;
export type UpdateRecurringExpenseInput = z.infer<
  typeof updateRecurringExpenseSchema
>;

export const RECURRING_EXPENSE_SELECT = {
  id: true,
  userId: true,
  name: true,
  amount: true,
  bucket: true,
  dueDay: true,
  paymentMethod: true,
  bankAccountId: true,
  creditCardId: true,
  categoryId: true,
  isActive: true,
  startMonth: true,
  createdAt: true,
  updatedAt: true,
  bankAccount: {
    select: {
      id: true,
      bankName: true,
      nickname: true,
      last4: true,
    },
  },
  creditCard: {
    select: {
      id: true,
      name: true,
      last4: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.RecurringExpenseSelect;

export type SelectedRecurringExpense = Prisma.RecurringExpenseGetPayload<{
  select: typeof RECURRING_EXPENSE_SELECT;
}>;

export type SerializedRecurringExpense = Omit<
  SelectedRecurringExpense,
  "amount"
> & {
  amount: string;
};

export function serializeRecurringExpense(
  row: SelectedRecurringExpense,
): SerializedRecurringExpense {
  return {
    ...row,
    amount: row.amount.toString(),
  };
}
