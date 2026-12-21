
import { z } from "zod";

const dateSchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}, "Invalid date");

export const createExpenseSchema = z.object({
  title: z.string().trim().min(1).max(150),
  amount: z.coerce.number().positive().finite(),
  date: dateSchema,
  bankAccountId: z.string().min(1),
  categoryId: z.string().min(1).nullable().optional(),
  tags: z.array(z.string().min(1)).optional().default([]),
  note: z.string().max(500).nullable().optional(),
});

export const updateExpenseSchema = createExpenseSchema
  .partial()
  .extend({
    tags: z.array(z.string().min(1)).optional(),
  });

export type CreateExpenseInput = z.infer<
  typeof createExpenseSchema
>;

export type UpdateExpenseInput = z.infer<
  typeof updateExpenseSchema
>;
