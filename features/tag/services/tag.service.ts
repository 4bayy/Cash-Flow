import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import { findUserById } from "@/features/user/services/user.service";
import {
  TAG_SELECT,
  type CreateTagInput,
  type SelectedTag,
  type UpdateTagInput,
} from "../types/tag.types";

export type TagDb = Pick<PrismaClient, "tag" | "user">;

export async function listTags(
  db: Pick<PrismaClient, "tag">,
  userId: string,
): Promise<SelectedTag[]> {
  return db.tag.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }],
    select: TAG_SELECT,
  });
}

export async function getTagById(
  db: Pick<PrismaClient, "tag">,
  id: string,
  userId: string,
): Promise<SelectedTag> {
  const tag = await db.tag.findFirst({
    where: { id, userId },
    select: TAG_SELECT,
  });

  if (!tag) {
    throw new ServiceError(404, "Tag not found");
  }

  return tag;
}

export async function createTag(
  db: TagDb,
  userId: string,
  input: CreateTagInput,
): Promise<SelectedTag> {
  const user = await findUserById(db, userId);
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  const existing = await db.tag.findFirst({
    where: {
      userId,
      name: {
        equals: input.name,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ServiceError(409, "Tag already exists");
  }

  return db.tag.create({
    data: {
      userId,
      name: input.name,
    },
    select: TAG_SELECT,
  });
}

export async function updateTag(
  db: Pick<PrismaClient, "tag">,
  id: string,
  userId: string,
  input: UpdateTagInput,
): Promise<SelectedTag> {
  const existing = await db.tag.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError(404, "Tag not found");
  }

  const duplicate = await db.tag.findFirst({
    where: {
      userId,
      name: {
        equals: input.name,
        mode: "insensitive",
      },
      NOT: { id },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ServiceError(409, "Tag already exists");
  }

  return db.tag.update({
    where: { id },
    data: { name: input.name },
    select: TAG_SELECT,
  });
}

export async function deleteTag(
  db: Pick<PrismaClient, "tag">,
  id: string,
  userId: string,
): Promise<{ id: string }> {
  const deleted = await db.tag.deleteMany({
    where: { id, userId },
  });

  if (deleted.count === 0) {
    throw new ServiceError(404, "Tag not found");
  }

  return { id };
}
