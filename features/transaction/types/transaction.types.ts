import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";
import {
  dateOnlyStringSchema,
  idSchema,
  paginationQuerySchema,
  positiveDecimalSchema,
} from "@/features/shared/validation";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);
export const transactionSourceSchema = z.enum(["MANUAL", "UPLOAD", "RECURRING"]);
export const transactionSortBySchema = z.enum([
  "date",
  "amount",
  "createdAt",
  "title",
]);

export const createTransactionSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  amount: positiveDecimalSchema,
  type: transactionTypeSchema.default("EXPENSE"),
  date: dateOnlyStringSchema,
  bankAccountId: idSchema,
  creditCardId: idSchema.nullable().optional(),
  categoryId: idSchema.nullable().optional(),
  recurringExpenseId: idSchema.nullable().optional(),
  tags: z.array(idSchema).optional().default([]),
  note: z.string().trim().max(500).nullable().optional(),
  source: transactionSourceSchema.default("MANUAL"),
});

export const updateTransactionSchema = z
  .object({
    title: z.string().trim().min(1).max(150).optional(),
    amount: positiveDecimalSchema.optional(),
    type: transactionTypeSchema.optional(),
    date: dateOnlyStringSchema.optional(),
    bankAccountId: idSchema.optional(),
    creditCardId: idSchema.nullable().optional(),
    categoryId: idSchema.nullable().optional(),
    recurringExpenseId: idSchema.nullable().optional(),
    tags: z.array(idSchema).optional(),
    note: z.string().trim().max(500).nullable().optional(),
    source: transactionSourceSchema.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "At least one field must be provided for update",
  });

export const listTransactionsQuerySchema = paginationQuerySchema.extend({
  startDate: dateOnlyStringSchema.optional(),
  endDate: dateOnlyStringSchema.optional(),
  categoryId: idSchema.optional(),
  type: transactionTypeSchema.optional(),
  bankAccountId: idSchema.optional(),
  creditCardId: idSchema.optional(),
  source: transactionSourceSchema.optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: transactionSortBySchema.default("date"),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;

export const TRANSACTION_SELECT = {
  id: true,
  userId: true,
  bankAccountId: true,
  creditCardId: true,
  categoryId: true,
  recurringExpenseId: true,
  title: true,
  amount: true,
  type: true,
  date: true,
  note: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  bankAccount: {
    select: {
      id: true,
      bankName: true,
      nickname: true,
      last4: true,
      type: true,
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
  tags: {
    select: {
      tag: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.TransactionSelect;

export type SelectedTransaction = Prisma.TransactionGetPayload<{
  select: typeof TRANSACTION_SELECT;
}>;

export type SerializedTransaction = Omit<
  SelectedTransaction,
  "amount" | "tags"
> & {
  amount: string;
  tags: { id: string; name: string }[];
};

export function serializeTransaction(
  row: SelectedTransaction,
): SerializedTransaction {
  return {
    ...row,
    amount: row.amount.toString(),
    tags: row.tags.map((entry) => entry.tag),
  };
}
