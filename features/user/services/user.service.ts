import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import {
  type CreateUserInput,
  type PublicUser,
  type UpdateUserInput,
  USER_PUBLIC_SELECT,
} from "../types/user.types";

export type UserDb = Pick<PrismaClient, "user">;
export type UserTxDb = Pick<PrismaClient, "$transaction" | "user">;

export async function findUserById(
  db: UserDb,
  userId: string,
): Promise<PublicUser | null> {
  return db.user.findUnique({
    where: { id: userId },
    select: USER_PUBLIC_SELECT,
  });
}

export async function getUserProfile(
  db: UserDb,
  userId: string,
): Promise<PublicUser> {
  const user = await findUserById(db, userId);
  if (!user) {
    throw new ServiceError(404, "User not found");
  }
  return user;
}

export async function createUser(
  db: UserDb,
  input: CreateUserInput,
): Promise<PublicUser> {
  const existing = await db.user.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ServiceError(409, "A user with this email already exists");
  }

  const passwordHash = input.password
    ? await bcrypt.hash(input.password, 12)
    : null;

  return db.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: USER_PUBLIC_SELECT,
  });
}

export async function updateUserProfile(
  db: UserDb,
  userId: string,
  input: UpdateUserInput,
): Promise<PublicUser> {
  const current = await findUserById(db, userId);
  if (!current) {
    throw new ServiceError(404, "User not found");
  }

  if (input.email && input.email.toLowerCase() !== current.email.toLowerCase()) {
    const emailTaken = await db.user.findFirst({
      where: {
        email: {
          equals: input.email,
          mode: "insensitive",
        },
        NOT: { id: userId },
      },
      select: { id: true },
    });

    if (emailTaken) {
      throw new ServiceError(409, "A user with this email already exists");
    }
  }

  return db.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.email !== undefined && { email: input.email }),
    },
    select: USER_PUBLIC_SELECT,
  });
}

export async function deleteUserAccount(
  db: UserTxDb,
  userId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw new ServiceError(404, "User not found");
    }

    // Remove transactions before cascading bank accounts because Transaction.bankAccount uses Restrict.
    await tx.transaction.deleteMany({
      where: { userId },
    });

    return tx.user.delete({
      where: { id: userId },
      select: { id: true },
    });
  });
}
