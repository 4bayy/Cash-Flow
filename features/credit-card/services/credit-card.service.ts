import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import {
  CREDIT_CARD_SELECT,
  type CreateCreditCardInput,
  type SerializedCreditCard,
  type UpdateCreditCardInput,
  serializeCreditCard,
} from "../types/credit-card.types";

export type CreditCardDb = Pick<PrismaClient, "creditCard" | "user">;

export async function listCreditCards(
  db: Pick<PrismaClient, "creditCard">,
  userId: string,
): Promise<SerializedCreditCard[]> {
  const cards = await db.creditCard.findMany({
    where: {
      userId,
      archivedAt: null,
    },
    orderBy: [{ createdAt: "desc" }],
    select: CREDIT_CARD_SELECT,
  });

  return cards.map(serializeCreditCard);
}

export async function getCreditCardById(
  db: Pick<PrismaClient, "creditCard">,
  id: string,
  userId: string,
): Promise<SerializedCreditCard> {
  const card = await db.creditCard.findFirst({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    select: CREDIT_CARD_SELECT,
  });

  if (!card) {
    throw new ServiceError(404, "Credit card not found");
  }

  return serializeCreditCard(card);
}

export async function createCreditCard(
  db: CreditCardDb,
  userId: string,
  input: CreateCreditCardInput,
): Promise<SerializedCreditCard> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  const duplicate = await db.creditCard.findFirst({
    where: {
      userId,
      archivedAt: null,
      last4: input.last4,
      name: {
        equals: input.name,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new ServiceError(
      409,
      "A credit card with these details already exists",
    );
  }

  const created = await db.creditCard.create({
    data: {
      userId,
      name: input.name,
      last4: input.last4,
      creditLimit: input.creditLimit,
      outstanding: input.outstanding,
      dueDay: input.dueDay,
    },
    select: CREDIT_CARD_SELECT,
  });

  return serializeCreditCard(created);
}

export async function updateCreditCard(
  db: Pick<PrismaClient, "creditCard">,
  id: string,
  userId: string,
  input: UpdateCreditCardInput,
): Promise<SerializedCreditCard> {
  const existing = await db.creditCard.findFirst({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    select: { id: true, name: true, last4: true },
  });
  if (!existing) {
    throw new ServiceError(404, "Credit card not found");
  }

  const nextName = input.name ?? existing.name;
  const nextLast4 = input.last4 ?? existing.last4;
  if (
    nextName.toLowerCase() !== existing.name.toLowerCase() ||
    nextLast4 !== existing.last4
  ) {
    const duplicate = await db.creditCard.findFirst({
      where: {
        userId,
        archivedAt: null,
        last4: nextLast4,
        name: {
          equals: nextName,
          mode: "insensitive",
        },
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ServiceError(
        409,
        "A credit card with these details already exists",
      );
    }
  }

  const updated = await db.creditCard.updateMany({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.last4 !== undefined && { last4: input.last4 }),
      ...(input.creditLimit !== undefined && {
        creditLimit: input.creditLimit,
      }),
      ...(input.outstanding !== undefined && {
        outstanding: input.outstanding,
      }),
      ...(input.dueDay !== undefined && { dueDay: input.dueDay }),
    },
  });

  if (updated.count === 0) {
    throw new ServiceError(404, "Credit card not found");
  }

  return getCreditCardById(db, id, userId);
}

export async function archiveCreditCard(
  db: Pick<PrismaClient, "creditCard">,
  id: string,
  userId: string,
): Promise<SerializedCreditCard> {
  const updated = await db.creditCard.updateMany({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    data: {
      archivedAt: new Date(),
    },
  });

  if (updated.count === 0) {
    throw new ServiceError(404, "Credit card not found");
  }

  const archived = await db.creditCard.findFirst({
    where: { id, userId },
    select: CREDIT_CARD_SELECT,
  });
  if (!archived) {
    throw new ServiceError(404, "Credit card not found");
  }

  return serializeCreditCard(archived);
}
