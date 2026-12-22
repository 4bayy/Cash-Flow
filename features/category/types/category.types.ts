import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(50),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(50),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const CATEGORY_SELECT = {
  id: true,
  userId: true,
  name: true,
  createdAt: true,
} satisfies Prisma.CategorySelect;

export type SelectedCategory = Prisma.CategoryGetPayload<{
  select: typeof CATEGORY_SELECT;
}>;
