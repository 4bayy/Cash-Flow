import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";
import {
  nonNegativeDecimalSchema,
  positiveDecimalSchema,
} from "@/features/shared/validation";

const last4Schema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Must contain exactly four digits");

export const createCreditCardSchema = z
  .object({
    name: z.string().trim().min(1, "Card name is required").max(100),
    last4: last4Schema,
    creditLimit: positiveDecimalSchema,
    outstanding: nonNegativeDecimalSchema.default("0"),
    dueDay: z.coerce.number().int().min(1).max(31),
  })
  .strict();

export const updateCreditCardSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    last4: last4Schema.optional(),
    creditLimit: positiveDecimalSchema.optional(),
    outstanding: nonNegativeDecimalSchema.optional(),
    dueDay: z.coerce.number().int().min(1).max(31).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "At least one field must be provided for update",
  });

export type CreateCreditCardInput = z.infer<typeof createCreditCardSchema>;
export type UpdateCreditCardInput = z.infer<typeof updateCreditCardSchema>;

export const CREDIT_CARD_SELECT = {
  id: true,
  name: true,
  last4: true,
  creditLimit: true,
  outstanding: true,
  dueDay: true,
  archivedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CreditCardSelect;

export type SelectedCreditCard = Prisma.CreditCardGetPayload<{
  select: typeof CREDIT_CARD_SELECT;
}>;

export type SerializedCreditCard = Omit<
  SelectedCreditCard,
  "creditLimit" | "outstanding"
> & {
  creditLimit: string;
  outstanding: string;
};

export function serializeCreditCard(
  card: SelectedCreditCard,
): SerializedCreditCard {
  return {
    ...card,
    creditLimit: card.creditLimit.toString(),
    outstanding: card.outstanding.toString(),
  };
}
