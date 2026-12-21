import type { Prisma, PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import { parseUtcDateOnly } from "@/features/shared/validation";
import {
  type CreateTransactionInput,
  type ListTransactionsQuery,
  type SerializedTransaction,
  TRANSACTION_SELECT,
  type UpdateTransactionInput,
  serializeTransaction,
} from "../types/transaction.types";

export type TransactionDb = Pick<
  PrismaClient,
  | "$transaction"
  | "transaction"
  | "bankAccount"
  | "creditCard"
  | "category"
  | "recurringExpense"
  | "tag"
  | "user"
>;

type RelationChecks = {
  bankAccountId?: string;
  creditCardId?: string | null;
  categoryId?: string | null;
  recurringExpenseId?: string | null;
  tags?: string[];
};

async function validateOwnedRelations(
  db: Pick<
    PrismaClient,
    "bankAccount" | "creditCard" | "category" | "recurringExpense" | "tag"
  >,
  userId: string,
  checks: RelationChecks,
): Promise<string[] | undefined> {
  if (checks.bankAccountId !== undefined) {
    const bankAccount = await db.bankAccount.findFirst({
      where: {
        id: checks.bankAccountId,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!bankAccount) {
      throw new ServiceError(404, "Bank account not found");
    }
  }

  if (checks.creditCardId) {
    const creditCard = await db.creditCard.findFirst({
      where: {
        id: checks.creditCardId,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!creditCard) {
      throw new ServiceError(404, "Credit card not found");
    }
  }

  if (checks.categoryId) {
    const category = await db.category.findFirst({
      where: {
        id: checks.categoryId,
        OR: [{ userId }, { userId: null }],
      },
      select: { id: true },
    });
    if (!category) {
      throw new ServiceError(404, "Category not found");
    }
  }

  if (checks.recurringExpenseId) {
    const recurring = await db.recurringExpense.findFirst({
      where: {
        id: checks.recurringExpenseId,
        userId,
      },
      select: { id: true },
    });
    if (!recurring) {
      throw new ServiceError(404, "Recurring expense not found");
    }
  }

  if (checks.tags !== undefined) {
    const uniqueTags = [...new Set(checks.tags)];
    if (uniqueTags.length > 0) {
      const existingTags = await db.tag.findMany({
        where: {
          id: { in: uniqueTags },
          userId,
        },
        select: { id: true },
      });
      if (existingTags.length !== uniqueTags.length) {
        throw new ServiceError(400, "One or more tags are invalid");
      }
    }
    return uniqueTags;
  }

  return undefined;
}

export async function listTransactions(
  db: Pick<PrismaClient, "transaction">,
  userId: string,
  query: ListTransactionsQuery,
): Promise<{
  items: SerializedTransaction[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> {
  const start = query.startDate ? parseUtcDateOnly(query.startDate) : null;
  const end = query.endDate ? parseUtcDateOnly(query.endDate) : null;

  if (start && end && start > end) {
    throw new ServiceError(400, "startDate must not be after endDate");
  }

  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(query.type !== undefined && { type: query.type }),
    ...(query.categoryId !== undefined && { categoryId: query.categoryId }),
    ...(query.bankAccountId !== undefined && {
      bankAccountId: query.bankAccountId,
    }),
    ...(query.creditCardId !== undefined && {
      creditCardId: query.creditCardId,
    }),
    ...(query.source !== undefined && { source: query.source }),
    ...((start || end) && {
      date: {
        ...(start && { gte: start }),
        ...(end && { lte: end }),
      },
    }),
    ...(query.search && {
      OR: [
        { title: { contains: query.search, mode: "insensitive" } },
        { note: { contains: query.search, mode: "insensitive" } },
      ],
    }),
  };

  const skip = (query.page - 1) * query.limit;

  const orderBy: Prisma.TransactionOrderByWithRelationInput[] = [
    { [query.sortBy]: query.sortOrder },
    ...(query.sortBy !== "createdAt" ? [{ createdAt: "desc" as const }] : []),
  ];

  const [total, rows] = await Promise.all([
    db.transaction.count({ where }),
    db.transaction.findMany({
      where,
      orderBy,
      skip,
      take: query.limit,
      select: TRANSACTION_SELECT,
    }),
  ]);

  return {
    items: rows.map(serializeTransaction),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getTransactionById(
  db: Pick<PrismaClient, "transaction">,
  id: string,
  userId: string,
  extraWhere?: Pick<Prisma.TransactionWhereInput, "type" | "source">,
): Promise<SerializedTransaction> {
  const row = await db.transaction.findFirst({
    where: {
      id,
      userId,
      ...extraWhere,
    },
    select: TRANSACTION_SELECT,
  });

  if (!row) {
    throw new ServiceError(404, "Transaction not found");
  }

  return serializeTransaction(row);
}

export async function createTransaction(
  db: TransactionDb,
  userId: string,
  input: CreateTransactionInput,
): Promise<SerializedTransaction> {
  const parsedDate = parseUtcDateOnly(input.date);
  if (!parsedDate) {
    throw new ServiceError(400, "Invalid date");
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  const uniqueTags =
    (await validateOwnedRelations(db, userId, {
      bankAccountId: input.bankAccountId,
      creditCardId: input.creditCardId ?? null,
      categoryId: input.categoryId ?? null,
      recurringExpenseId: input.recurringExpenseId ?? null,
      tags: input.tags,
    })) ?? [];

  const created = await db.transaction.create({
    data: {
      userId,
      title: input.title,
      amount: input.amount,
      type: input.type,
      date: parsedDate,
      bankAccountId: input.bankAccountId,
      creditCardId: input.creditCardId ?? null,
      categoryId: input.categoryId ?? null,
      recurringExpenseId: input.recurringExpenseId ?? null,
      note: input.note ?? null,
      source: input.source,
      tags: {
        create: uniqueTags.map((tagId) => ({
          tag: { connect: { id: tagId } },
        })),
      },
    },
    select: TRANSACTION_SELECT,
  });

  return serializeTransaction(created);
}

export async function updateTransaction(
  db: TransactionDb,
  id: string,
  userId: string,
  input: UpdateTransactionInput,
  extraWhere?: Pick<Prisma.TransactionWhereInput, "type" | "source">,
): Promise<SerializedTransaction> {
  const existing = await db.transaction.findFirst({
    where: {
      id,
      userId,
      ...extraWhere,
    },
    select: { id: true },
  });
  if (!existing) {
    throw new ServiceError(404, "Transaction not found");
  }

  let parsedDate: Date | undefined;
  if (input.date !== undefined) {
    const d = parseUtcDateOnly(input.date);
    if (!d) {
      throw new ServiceError(400, "Invalid date");
    }
    parsedDate = d;
  }

  const uniqueTags = await validateOwnedRelations(db, userId, {
    bankAccountId: input.bankAccountId,
    creditCardId: input.creditCardId,
    categoryId: input.categoryId,
    recurringExpenseId: input.recurringExpenseId,
    tags: input.tags,
  });

  const updated = await db.$transaction(async (tx) => {
    const updateCount = await tx.transaction.updateMany({
      where: {
        id,
        userId,
        ...extraWhere,
      },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.amount !== undefined && {
          amount: input.amount,
        }),
        ...(input.type !== undefined && { type: input.type }),
        ...(parsedDate !== undefined && { date: parsedDate }),
        ...(input.bankAccountId !== undefined && {
          bankAccountId: input.bankAccountId,
        }),
        ...(input.creditCardId !== undefined && {
          creditCardId: input.creditCardId,
        }),
        ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
        ...(input.recurringExpenseId !== undefined && {
          recurringExpenseId: input.recurringExpenseId,
        }),
        ...(input.note !== undefined && { note: input.note }),
        ...(input.source !== undefined && { source: input.source }),
      },
    });

    if (updateCount.count === 0) {
      throw new ServiceError(404, "Transaction not found");
    }

    if (uniqueTags !== undefined) {
      await tx.transactionTag.deleteMany({
        where: { transactionId: id },
      });

      if (uniqueTags.length > 0) {
        await tx.transactionTag.createMany({
          data: uniqueTags.map((tagId) => ({
            transactionId: id,
            tagId,
          })),
        });
      }
    }

    const fresh = await tx.transaction.findFirst({
      where: { id, userId },
      select: TRANSACTION_SELECT,
    });
    if (!fresh) {
      throw new ServiceError(404, "Transaction not found");
    }
    return fresh;
  });

  return serializeTransaction(updated);
}

export async function deleteTransaction(
  db: Pick<PrismaClient, "transaction">,
  id: string,
  userId: string,
  extraWhere?: Pick<Prisma.TransactionWhereInput, "type" | "source">,
): Promise<{ id: string }> {
  const deleted = await db.transaction.deleteMany({
    where: {
      id,
      userId,
      ...extraWhere,
    },
  });

  if (deleted.count === 0) {
    throw new ServiceError(404, "Transaction not found");
  }

  return { id };
}
