import { z } from "zod";
import type { Prisma } from "@/src/generated/prisma/client";

export const createTagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(40),
});

export const updateTagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(40),
});

export type CreateTagInput = z.infer<typeof createTagSchema>;
export type UpdateTagInput = z.infer<typeof updateTagSchema>;

export const TAG_SELECT = {
  id: true,
  userId: true,
  name: true,
} satisfies Prisma.TagSelect;

export type SelectedTag = Prisma.TagGetPayload<{
  select: typeof TAG_SELECT;
}>;
