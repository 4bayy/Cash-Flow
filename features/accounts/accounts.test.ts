import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createBankAccountSchema,
  deleteBankAccountBodySchema,
  getDatabaseErrorCode,
  openingBalanceSchema,
} from "./schemas";
import {
  archiveBankAccount,
  createBankAccount,
  getBankAccountById,
  listBankAccounts,
} from "./service";

function makeAccountRow(overrides: Partial<Record<string, unknown>> = {}) {
  const now = new Date("2026-01-01T00:00:00.000Z");
  return {
    id: "acc_1",
    userId: "user_1",
    bankName: "HDFC Bank",
    holderName: "Asha Rao",
    type: "SAVINGS" as const,
    last4: "4821",
    ifsc: "HDFC0001234",
    nickname: "Primary",
    openingBalance: { toString: () => "12500.50" },
    isDefault: true,
    archivedAt: null as Date | null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("bank account Zod schemas", () => {
  it("normalizes IFSC and empty nickname on valid create input", () => {
    const parsed = createBankAccountSchema.safeParse({
      userId: "user_1",
      bankName: "HDFC Bank",
      holderName: "Asha Rao",
      type: "SAVINGS",
      last4: "4821",
      ifsc: "hdfc0001234",
      nickname: "   ",
      openingBalance: "1500.25",
      isDefault: true,
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.ifsc, "HDFC0001234");
      assert.equal(parsed.data.nickname, null);
      assert.equal(parsed.data.openingBalance, "1500.25");
    }
  });

  it("rejects full account numbers and unknown fields", () => {
    const parsed = createBankAccountSchema.safeParse({
      userId: "user_1",
      bankName: "HDFC Bank",
      holderName: "Asha Rao",
      type: "SAVINGS",
      last4: "123456789012",
      ifsc: "HDFC0001234",
      accountNumber: "123456789012",
    });

    assert.equal(parsed.success, false);
  });

  it("rejects invalid opening balances", () => {
    assert.equal(openingBalanceSchema.safeParse("-10").success, false);
    assert.equal(openingBalanceSchema.safeParse("10.123").success, false);
    assert.equal(openingBalanceSchema.safeParse("abc").success, false);
    assert.equal(openingBalanceSchema.safeParse("0").success, true);
  });

  it("validates delete body schema strictly", () => {
    assert.equal(
      deleteBankAccountBodySchema.safeParse({ userId: "user_1" }).success,
      true,
    );
    assert.equal(
      deleteBankAccountBodySchema.safeParse({ userId: "" }).success,
      false,
    );
    assert.equal(
      deleteBankAccountBodySchema.safeParse({ userId: "user_1", extra: true })
        .success,
      false,
    );
  });

  it("extracts PostgreSQL and Prisma unique constraint codes", () => {
    assert.equal(getDatabaseErrorCode({ code: "P2002" }), "P2002");
    assert.equal(
      getDatabaseErrorCode({ meta: { code: "23505" } }),
      "23505",
    );
    assert.equal(getDatabaseErrorCode(new Error("boom")), undefined);
  });
});

describe("bank account ownership and service mutations", () => {
  it("lists only non-archived accounts for the given userId", async () => {
    const rows = [
      makeAccountRow({ id: "acc_1", userId: "user_1", archivedAt: null }),
      makeAccountRow({ id: "acc_2", userId: "user_2", archivedAt: null }),
      makeAccountRow({
        id: "acc_3",
        userId: "user_1",
        archivedAt: new Date("2026-01-02T00:00:00.000Z"),
      }),
    ];

    const fakeDb = {
      bankAccount: {
        findMany: async ({
          where,
        }: {
          where: { userId: string; archivedAt: null };
        }) =>
          rows.filter(
            (r) =>
              r.userId === where.userId && r.archivedAt === where.archivedAt,
          ),
      },
    };

    const result = await listBankAccounts(
      fakeDb as unknown as Parameters<typeof listBankAccounts>[0],
      "user_1",
    );
    assert.equal(result.length, 1);
    assert.equal(result[0]?.id, "acc_1");
    assert.equal(result[0]?.openingBalance, "12500.50");
  });

  it("blocks reading another user's bank account by id", async () => {
    const rows = [makeAccountRow({ id: "acc_1", userId: "user_1" })];

    const fakeDb = {
      bankAccount: {
        findFirst: async ({
          where,
        }: {
          where: { id: string; userId: string; archivedAt: null };
        }) =>
          rows.find(
            (r) =>
              r.id === where.id &&
              r.userId === where.userId &&
              r.archivedAt === where.archivedAt,
          ) ?? null,
      },
    };

    const foreignRead = await getBankAccountById(
      fakeDb as unknown as Parameters<typeof getBankAccountById>[0],
      "acc_1",
      "user_2",
    );
    assert.equal(foreignRead, null);

    const ownedRead = await getBankAccountById(
      fakeDb as unknown as Parameters<typeof getBankAccountById>[0],
      "acc_1",
      "user_1",
    );
    assert.equal(ownedRead?.id, "acc_1");
  });

  it("returns null on create when user does not exist, and resets prior defaults when isDefault is true", async () => {
    let clearedDefaultWhere: unknown = null;
    const tx = {
      $queryRaw: async (_strings: TemplateStringsArray, userId: string) =>
        userId === "user_1" ? [{ id: "user_1" }] : [],
      bankAccount: {
        updateMany: async (args: { where: unknown; data: unknown }) => {
          clearedDefaultWhere = args.where;
          return { count: 1 };
        },
        create: async ({ data }: { data: Record<string, unknown> }) =>
          makeAccountRow({
            id: "acc_new",
            userId: data.userId,
            bankName: data.bankName,
            holderName: data.holderName,
            type: data.type,
            last4: data.last4,
            ifsc: data.ifsc,
            isDefault: data.isDefault,
          }),
      },
    };

    const fakeDb = {
      $transaction: async <T>(fn: (client: typeof tx) => Promise<T>) => fn(tx),
    };

    const missingUserResult = await createBankAccount(
      fakeDb as unknown as Parameters<typeof createBankAccount>[0],
      {
        userId: "missing_user",
        bankName: "ICICI",
        holderName: "Asha",
        type: "SAVINGS",
        last4: "1111",
        ifsc: "ICIC0001234",
        nickname: null,
        openingBalance: "0",
        isDefault: true,
      },
    );
    assert.equal(missingUserResult, null);

    const created = await createBankAccount(
      fakeDb as unknown as Parameters<typeof createBankAccount>[0],
      {
        userId: "user_1",
        bankName: "ICICI",
        holderName: "Asha",
        type: "SAVINGS",
        last4: "1111",
        ifsc: "ICIC0001234",
        nickname: null,
        openingBalance: "1000",
        isDefault: true,
      },
    );
    assert.equal(created?.id, "acc_new");
    assert.deepEqual(clearedDefaultWhere, {
      userId: "user_1",
      archivedAt: null,
      isDefault: true,
    });
  });

  it("archives an owned active account and prevents archiving another user's account", async () => {
    const rows = [
      makeAccountRow({ id: "acc_1", userId: "user_1", isDefault: true }),
    ];

    const tx = {
      bankAccount: {
        findFirst: async ({
          where,
        }: {
          where: { id: string; userId: string; archivedAt?: null };
        }) =>
          rows.find(
            (r) =>
              r.id === where.id &&
              r.userId === where.userId &&
              (where.archivedAt === undefined ||
                r.archivedAt === where.archivedAt),
          ) ?? null,
        updateMany: async ({
          where,
          data,
        }: {
          where: { id: string; userId: string; archivedAt: null };
          data: { archivedAt: Date; isDefault: boolean };
        }) => {
          const target = rows.find(
            (r) =>
              r.id === where.id &&
              r.userId === where.userId &&
              r.archivedAt === null,
          );
          if (!target) return { count: 0 };
          target.archivedAt = data.archivedAt;
          target.isDefault = data.isDefault;
          return { count: 1 };
        },
      },
    };

    const fakeDb = {
      $transaction: async <T>(fn: (client: typeof tx) => Promise<T>) => fn(tx),
    };

    const unauthorized = await archiveBankAccount(
      fakeDb as unknown as Parameters<typeof archiveBankAccount>[0],
      "acc_1",
      "user_2",
    );
    assert.equal(unauthorized, null);
    assert.equal(rows[0]?.archivedAt, null);

    const archived = await archiveBankAccount(
      fakeDb as unknown as Parameters<typeof archiveBankAccount>[0],
      "acc_1",
      "user_1",
    );
    assert.ok(archived);
    assert.equal(archived.id, "acc_1");
    assert.equal(archived.isDefault, false);
    assert.ok(archived.archivedAt instanceof Date);

    const secondArchive = await archiveBankAccount(
      fakeDb as unknown as Parameters<typeof archiveBankAccount>[0],
      "acc_1",
      "user_1",
    );
    assert.equal(secondArchive, null);
  });
});
