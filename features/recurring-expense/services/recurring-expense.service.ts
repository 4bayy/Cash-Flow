import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import { parseUtcMonthStart } from "@/features/shared/validation";
import {
  type CreateRecurringExpenseInput,
  RECURRING_EXPENSE_SELECT,
  type SerializedRecurringExpense,
  type UpdateRecurringExpenseInput,
  serializeRecurringExpense,
} from "../types/recurring-expense.types";

export type RecurringExpenseDb = Pick<
  PrismaClient,
  "recurringExpense" | "bankAccount" | "creditCard" | "category" | "user"
>;

async function validateRecurringRelations(
  db: Pick<PrismaClient, "bankAccount" | "creditCard" | "category">,
  userId: string,
  relations: {
    bankAccountId?: string | null;
    creditCardId?: string | null;
    categoryId?: string | null;
  },
) {
  if (relations.bankAccountId) {
    const account = await db.bankAccount.findFirst({
      where: {
        id: relations.bankAccountId,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!account) {
      throw new ServiceError(404, "Bank account not found");
    }
  }

  if (relations.creditCardId) {
    const card = await db.creditCard.findFirst({
      where: {
        id: relations.creditCardId,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!card) {
      throw new ServiceError(404, "Credit card not found");
    }
  }

  if (relations.categoryId) {
    const category = await db.category.findFirst({
      where: {
        id: relations.categoryId,
        OR: [{ userId }, { userId: null }],
      },
      select: { id: true },
    });
    if (!category) {
      throw new ServiceError(404, "Category not found");
    }
  }
}

export async function listRecurringExpenses(
  db: Pick<PrismaClient, "recurringExpense">,
  userId: string,
  isActive?: boolean,
): Promise<SerializedRecurringExpense[]> {
  const rows = await db.recurringExpense.findMany({
    where: {
      userId,
      ...(isActive !== undefined && { isActive }),
    },
    orderBy: [{ isActive: "desc" }, { dueDay: "asc" }, { createdAt: "desc" }],
    select: RECURRING_EXPENSE_SELECT,
  });

  return rows.map(serializeRecurringExpense);
}

export async function getRecurringExpenseById(
  db: Pick<PrismaClient, "recurringExpense">,
  id: string,
  userId: string,
): Promise<SerializedRecurringExpense> {
  const row = await db.recurringExpense.findFirst({
    where: { id, userId },
    select: RECURRING_EXPENSE_SELECT,
  });

  if (!row) {
    throw new ServiceError(404, "Recurring expense not found");
  }

  return serializeRecurringExpense(row);
}

export async function createRecurringExpense(
  db: RecurringExpenseDb,
  userId: string,
  input: CreateRecurringExpenseInput,
): Promise<SerializedRecurringExpense> {
  const startMonth = parseUtcMonthStart(input.startMonth);
  if (!startMonth) {
    throw new ServiceError(400, "Invalid startMonth");
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  await validateRecurringRelations(db, userId, {
    bankAccountId: input.bankAccountId ?? null,
    creditCardId: input.creditCardId ?? null,
    categoryId: input.categoryId ?? null,
  });

  const created = await db.recurringExpense.create({
    data: {
      userId,
      name: input.name,
      amount: input.amount,
      bucket: input.bucket,
      dueDay: input.dueDay,
      paymentMethod: input.paymentMethod,
      bankAccountId: input.bankAccountId ?? null,
      creditCardId: input.creditCardId ?? null,
      categoryId: input.categoryId ?? null,
      isActive: input.isActive,
      startMonth,
    },
    select: RECURRING_EXPENSE_SELECT,
  });

  return serializeRecurringExpense(created);
}

export async function updateRecurringExpense(
  db: RecurringExpenseDb,
  id: string,
  userId: string,
  input: UpdateRecurringExpenseInput,
): Promise<SerializedRecurringExpense> {
  const existing = await db.recurringExpense.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ServiceError(404, "Recurring expense not found");
  }

  let parsedStartMonth: Date | undefined;
  if (input.startMonth !== undefined) {
    const parsed = parseUtcMonthStart(input.startMonth);
    if (!parsed) {
      throw new ServiceError(400, "Invalid startMonth");
    }
    parsedStartMonth = parsed;
  }

  await validateRecurringRelations(db, userId, {
    bankAccountId: input.bankAccountId,
    creditCardId: input.creditCardId,
    categoryId: input.categoryId,
  });

  const updated = await db.recurringExpense.updateMany({
    where: { id, userId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.amount !== undefined && {
        amount: input.amount,
      }),
      ...(input.bucket !== undefined && { bucket: input.bucket }),
      ...(input.dueDay !== undefined && { dueDay: input.dueDay }),
      ...(input.paymentMethod !== undefined && {
        paymentMethod: input.paymentMethod,
      }),
      ...(input.bankAccountId !== undefined && {
        bankAccountId: input.bankAccountId,
      }),
      ...(input.creditCardId !== undefined && {
        creditCardId: input.creditCardId,
      }),
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(parsedStartMonth !== undefined && { startMonth: parsedStartMonth }),
    },
  });

  if (updated.count === 0) {
    throw new ServiceError(404, "Recurring expense not found");
  }

  return getRecurringExpenseById(db, id, userId);
}

export async function updateRecurringExpenseStatus(
  db: Pick<PrismaClient, "recurringExpense">,
  id: string,
  userId: string,
  isActive: boolean,
): Promise<SerializedRecurringExpense> {
  const updated = await db.recurringExpense.updateMany({
    where: { id, userId },
    data: { isActive },
  });

  if (updated.count === 0) {
    throw new ServiceError(404, "Recurring expense not found");
  }

  return getRecurringExpenseById(db, id, userId);
}

export async function deleteRecurringExpense(
  db: Pick<PrismaClient, "recurringExpense">,
  id: string,
  userId: string,
): Promise<{ id: string }> {
  const deleted = await db.recurringExpense.deleteMany({
    where: { id, userId },
  });

  if (deleted.count === 0) {
    throw new ServiceError(404, "Recurring expense not found");
  }

  return { id };
}
