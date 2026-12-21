import { z } from "zod";

export const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required")
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid identifier format");

export const nonNegativeDecimalSchema = z
  .union([z.number().finite().nonnegative(), z.string().trim()])
  .transform((value) => String(value).trim())
  .refine((value) => /^\d{1,12}(?:\.\d{1,2})?$/.test(value), {
    message: "Must be a non-negative amount with at most two decimal places",
  });

export const positiveDecimalSchema = nonNegativeDecimalSchema.refine(
  (value) => Number(value) > 0,
  { message: "Amount must be greater than 0" },
);

export function parseUtcDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? parsed : null;
}

export const dateOnlyStringSchema = z
  .string()
  .trim()
  .refine((value) => parseUtcDateOnly(value) !== null, {
    message: "Must be a valid date in YYYY-MM-DD format",
  });

export function parseUtcMonthStart(value: string): Date | null {
  const normalized = /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value;
  return parseUtcDateOnly(normalized);
}

export const monthOrDateStringSchema = z
  .string()
  .trim()
  .refine((value) => parseUtcMonthStart(value) !== null, {
    message: "Must be a valid date in YYYY-MM or YYYY-MM-DD format",
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
