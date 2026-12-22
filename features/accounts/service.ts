import type { PrismaClient } from "@/src/generated/prisma/client";
import {
  BANK_ACCOUNT_SELECT,
  type CreateBankAccountInput,
  type SerializedBankAccount,
  serializeBankAccount,
} from "./schemas";

export type BankAccountDb = Pick<PrismaClient, "$transaction" | "bankAccount">;

export type ArchivedBankAccount = SerializedBankAccount & {
  archivedAt: Date | null;
};

export async function listBankAccounts(
  db: Pick<PrismaClient, "bankAccount">,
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
  db: Pick<PrismaClient, "bankAccount">,
  id: string,
  userId: string,
): Promise<SerializedBankAccount | null> {
  const account = await db.bankAccount.findFirst({
    where: {
      id,
      userId,
      archivedAt: null,
    },
    select: BANK_ACCOUNT_SELECT,
  });

  return account ? serializeBankAccount(account) : null;
}

export async function createBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  input: CreateBankAccountInput,
): Promise<SerializedBankAccount | null> {


  
  const created = await db.$transaction(async (tx) => {
    // Lock the user row so concurrent default-account creations cannot leave two defaults.
    const users = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "User" WHERE "id" = ${input.userId} FOR UPDATE
    `;
    if (users.length === 0) return null;

    if (input.isDefault) {
      await tx.bankAccount.updateMany({
        where: {
          userId: input.userId,
          archivedAt: null,
          isDefault: true,
        },
        data: { isDefault: false },
      });
    }

    return tx.bankAccount.create({
      data: {
        userId: input.userId,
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

  return created ? serializeBankAccount(created) : null;
}

export async function archiveBankAccount(
  db: Pick<PrismaClient, "$transaction">,
  id: string,
  userId: string,
): Promise<ArchivedBankAccount | null> {
  const archived = await db.$transaction(async (tx) => {
    const existing = await tx.bankAccount.findFirst({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      select: { id: true },
    });
    if (!existing) return null;

    const archivedAt = new Date();
    const updated = await tx.bankAccount.updateMany({
      where: {
        id,
        userId,
        archivedAt: null,
      },
      data: {
        archivedAt,
        isDefault: false,
      },
    });
    if (updated.count === 0) return null;

    return tx.bankAccount.findFirst({
      where: {
        id,
        userId,
      },
      select: {
        ...BANK_ACCOUNT_SELECT,
        archivedAt: true,
      },
    });
  });

  if (!archived) return null;

  return {
    ...serializeBankAccount(archived),
    archivedAt: archived.archivedAt,
  };
}
