import type { PrismaClient } from "@/src/generated/prisma/client";
import { ServiceError } from "@/features/shared/errors";
import {
  BANK_ACCOUNT_SELECT,
  type CreateBankAccountInput,
  type SerializedBankAccount,
  type UpdateBankAccountInput,
  serializeBankAccount,
} from "../types/bank-account.types";

export type BankAccountReadDb = Pick<PrismaClient, "bankAccount">;
export type BankAccountTxDb = Pick<PrismaClient, "$transaction" | "bankAccount">;

export async function listBankAccounts(
  db: BankAccountReadDb,
  userId: string,
): Promise<SerializedBankAccount[]> {
  const accounts = await db.bankAccount.findMany({
    where: {
      userId,
      archivedAt: null,
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: BANK_ACCOUNT_SELECT,
  });

  return accounts.map(serializeBankAccount);
}

export async function getBankAccountById(
  db: BankAccountReadDb,
  id: string,
  userId: string,
): Promise<SerializedBankAccount> {
  const account = await db.bankAccount.findFirst({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    select: BANK_ACCOUNT_SELECT,
  });

  if (!account) {
    throw new ServiceError(404, "Bank account not found");
  }

  return serializeBankAccount(account);
}

export async function createBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  userId: string,
  input: CreateBankAccountInput,
): Promise<SerializedBankAccount> {
  const created = await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      throw new ServiceError(404, "User not found");
    }

    const duplicate = await tx.bankAccount.findFirst({
      where: {
        userId,
        ifsc: input.ifsc,
        last4: input.last4,
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ServiceError(
        409,
        "A bank account with these details already exists",
      );
    }

    if (input.isDefault) {
      await tx.bankAccount.updateMany({
        where: {
          userId,
          archivedAt: null,
          isDefault: true,
        },
        data: { isDefault: false },
      });
    }

    return tx.bankAccount.create({
      data: {
        userId,
        bankName: input.bankName,
        holderName: input.holderName,
        type: input.type,
        last4: input.last4,
        ifsc: input.ifsc,
        nickname: input.nickname ?? null,
        openingBalance: input.openingBalance,
        isDefault: input.isDefault,
      },
      select: BANK_ACCOUNT_SELECT,
    });
  });

  return serializeBankAccount(created);
}

export async function updateBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  id: string,
  userId: string,
  input: UpdateBankAccountInput,
): Promise<SerializedBankAccount> {
  const updated = await db.$transaction(async (tx) => {
    const existing = await tx.bankAccount.findFirst({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      select: { id: true, ifsc: true, last4: true },
    });
    if (!existing) {
      throw new ServiceError(404, "Bank account not found");
    }

    const nextIfsc = input.ifsc ?? existing.ifsc;
    const nextLast4 = input.last4 ?? existing.last4;
    if (nextIfsc !== existing.ifsc || nextLast4 !== existing.last4) {
      const duplicate = await tx.bankAccount.findFirst({
        where: {
          userId,
          ifsc: nextIfsc,
          last4: nextLast4,
          NOT: { id },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ServiceError(
          409,
          "A bank account with these details already exists",
        );
      }
    }

    if (input.isDefault === true) {
      await tx.bankAccount.updateMany({
        where: {
          userId,
          archivedAt: null,
          isDefault: true,
          NOT: { id },
        },
        data: { isDefault: false },
      });
    }

    const result = await tx.bankAccount.updateMany({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      data: {
        ...(input.bankName !== undefined && { bankName: input.bankName }),
        ...(input.holderName !== undefined && { holderName: input.holderName }),
        ...(input.type !== undefined && { type: input.type }),
        ...(input.last4 !== undefined && { last4: input.last4 }),
        ...(input.ifsc !== undefined && { ifsc: input.ifsc }),
        ...(input.nickname !== undefined && { nickname: input.nickname }),
        ...(input.openingBalance !== undefined && {
          openingBalance: input.openingBalance,
        }),
        ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
      },
    });
    if (result.count === 0) {
      throw new ServiceError(404, "Bank account not found");
    }

    const fresh = await tx.bankAccount.findFirst({
      where: { id, userId, archivedAt: null },
      select: BANK_ACCOUNT_SELECT,
    });
    if (!fresh) {
      throw new ServiceError(404, "Bank account not found");
    }
    return fresh;
  });

  return serializeBankAccount(updated);
}

export async function setDefaultBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  id: string,
  userId: string,
): Promise<SerializedBankAccount> {
  const updated = await db.$transaction(async (tx) => {
    const existing = await tx.bankAccount.findFirst({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!existing) {
      throw new ServiceError(404, "Bank account not found");
    }

    await tx.bankAccount.updateMany({
      where: {
        userId,
        archivedAt: null,
        isDefault: true,
        NOT: { id },
      },
      data: { isDefault: false },
    });

    await tx.bankAccount.updateMany({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      data: { isDefault: true },
    });

    const fresh = await tx.bankAccount.findFirst({
      where: { id, userId, archivedAt: null },
      select: BANK_ACCOUNT_SELECT,
    });
    if (!fresh) {
      throw new ServiceError(404, "Bank account not found");
    }
    return fresh;
  });

  return serializeBankAccount(updated);
}

export async function archiveBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  id: string,
  userId: string,
): Promise<SerializedBankAccount> {
  const archived = await db.$transaction(async (tx) => {
    const existing = await tx.bankAccount.findFirst({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!existing) {
      throw new ServiceError(404, "Bank account not found");
    }

    const updated = await tx.bankAccount.updateMany({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      data: {
        archivedAt: new Date(),
        isDefault: false,
      },
    });
    if (updated.count === 0) {
      throw new ServiceError(404, "Bank account not found");
    }

    const fresh = await tx.bankAccount.findFirst({
      where: { id, userId },
      select: BANK_ACCOUNT_SELECT,
    });
    if (!fresh) {
      throw new ServiceError(404, "Bank account not found");
    }
    return fresh;
  });

  return serializeBankAccount(archived);
}
