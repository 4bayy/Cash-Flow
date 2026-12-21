import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import { findUserById } from "@/features/user/services/user.service";
import {
  CATEGORY_SELECT,
  type CreateCategoryInput,
  type SelectedCategory,
  type UpdateCategoryInput,
} from "../types/category.types";

export type CategoryDb = Pick<PrismaClient, "category" | "user">;

export async function listCategories(
  db: Pick<PrismaClient, "category">,
  userId: string,
): Promise<SelectedCategory[]> {
  return db.category.findMany({
    where: {
      OR: [{ userId }, { userId: null }],
    },
    orderBy: [{ name: "asc" }],
    select: CATEGORY_SELECT,
  });
}

export async function getCategoryById(
  db: Pick<PrismaClient, "category">,
  id: string,
  userId: string,
): Promise<SelectedCategory> {
  const category = await db.category.findFirst({
    where: {
      id,
      OR: [{ userId }, { userId: null }],
    },
    select: CATEGORY_SELECT,
  });

  if (!category) {
    throw new ServiceError(404, "Category not found");
  }

  return category;
}

export async function createCategory(
  db: CategoryDb,
  userId: string,
  input: CreateCategoryInput,
): Promise<SelectedCategory> {
  const user = await findUserById(db, userId);
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  const existingCategory = await db.category.findFirst({
    where: {
      OR: [{ userId }, { userId: null }],
      name: {
        equals: input.name,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (existingCategory) {
    throw new ServiceError(409, "Category already exists");
  }

  return db.category.create({
    data: {
      userId,
      name: input.name,
    },
    select: CATEGORY_SELECT,
  });
}

export async function updateCategory(
  db: Pick<PrismaClient, "category">,
  id: string,
  userId: string,
  input: UpdateCategoryInput,
): Promise<SelectedCategory> {
  const existing = await db.category.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError(404, "Category not found");
  }

  const duplicate = await db.category.findFirst({
    where: {
      OR: [{ userId }, { userId: null }],
      name: {
        equals: input.name,
        mode: "insensitive",
      },
      NOT: { id },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ServiceError(409, "Category already exists");
  }

  return db.category.update({
    where: { id },
    data: { name: input.name },
    select: CATEGORY_SELECT,
  });
}

export async function deleteCategory(
  db: Pick<PrismaClient, "category">,
  id: string,
  userId: string,
): Promise<{ id: string }> {
  const deleted = await db.category.deleteMany({
    where: { id, userId },
  });

  if (deleted.count === 0) {
    throw new ServiceError(404, "Category not found");
  }

  return { id };
}
