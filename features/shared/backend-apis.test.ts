import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { ServiceError, handleRouteError } from "./errors";
import { resolveRequestUserId } from "./http";
import { createUser, deleteUserAccount, updateUserProfile } from "@/features/user/services/user.service";
import {
  archiveBankAccount,
  createBankAccount,
  setDefaultBankAccount,
} from "@/features/bank-account/services/bank-account.service";
import {
  deleteCategory,
  updateCategory,
} from "@/features/category/services/category.service";
import {
  createTransaction,
  listTransactions,
} from "@/features/transaction/services/transaction.service";
import { updateRecurringExpenseStatus } from "@/features/recurring-expense/services/recurring-expense.service";
import {
  archiveCreditCard,
  createCreditCard,
} from "@/features/credit-card/services/credit-card.service";
import { createTag, deleteTag } from "@/features/tag/services/tag.service";
import { createCreditCardSchema } from "@/features/credit-card/types/credit-card.types";
import { createRecurringExpenseSchema } from "@/features/recurring-expense/types/recurring-expense.types";
import { listTransactionsQuerySchema } from "@/features/transaction/types/transaction.types";

describe("shared auth & error handling", () => {
  it("returns 401 when unauthenticated", async () => {
    const req = new NextRequest("http://localhost/api/v1/categories");
    const res = await resolveRequestUserId(req);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.response.status, 401);
      assert.deepEqual(await res.response.json(), {
        success: false,
        message: "Unauthorized",
      });
    }
  });

  it("maps ServiceError and Prisma error codes cleanly without leaking internals", async () => {
    const notFound = handleRouteError(
      new ServiceError(404, "Bank account not found"),
      "test:",
    );
    assert.equal(notFound.status, 404);

    const conflict = handleRouteError({ code: "P2002" }, "test:", "Already exists");
    assert.equal(conflict.status, 409);

    const internal = handleRouteError(
      new Error("postgres://secret:pass@db/prod"),
      "test:",
    );
    assert.equal(internal.status, 500);
    assert.deepEqual(await internal.json(), {
      success: false,
      message: "Internal server error",
    });
  });
});

describe("User service", () => {
  it("hashes password on create and never selects passwordHash", async () => {
    let createdData: Record<string, unknown> | undefined;
    let selectedFields: Record<string, boolean> | undefined;

    const fakeDb = {
      user: {
        findFirst: async () => null,
        create: async ({
          data,
          select,
        }: {
          data: Record<string, unknown>;
          select: Record<string, boolean>;
        }) => {
          createdData = data;
          selectedFields = select;
          return {
            id: "user_1",
            name: data.name,
            email: data.email,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
        },
      },
    };

    const user = await createUser(
      fakeDb as unknown as Parameters<typeof createUser>[0],
      {
        name: "Asha",
        email: "asha@example.com",
        password: "supersecretpassword",
      },
    );

    assert.equal(user.id, "user_1");
    assert.ok(typeof createdData?.passwordHash === "string");
    assert.notEqual(createdData?.passwordHash, "supersecretpassword");
    assert.equal("passwordHash" in (selectedFields ?? {}), false);
  });

  it("rejects duplicate email on update and deletes transactions before user", async () => {
    const ops: string[] = [];
    const fakeDb = {
      user: {
        findUnique: async () => ({
          id: "user_1",
          name: "Asha",
          email: "asha@example.com",
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        findFirst: async () => ({ id: "user_2" }),
      },
      $transaction: async <T>(
        fn: (tx: {
          user: {
            findUnique: () => Promise<{ id: string }>;
            delete: () => Promise<{ id: string }>;
          };
          transaction: {
            deleteMany: () => Promise<{ count: number }>;
          };
        }) => Promise<T>,
      ) =>
        fn({
          user: {
            findUnique: async () => {
              ops.push("findUser");
              return { id: "user_1" };
            },
            delete: async () => {
              ops.push("deleteUser");
              return { id: "user_1" };
            },
          },
          transaction: {
            deleteMany: async () => {
              ops.push("deleteTransactions");
              return { count: 2 };
            },
          },
        }),
    };

    await assert.rejects(
      () =>
        updateUserProfile(
          fakeDb as unknown as Parameters<typeof updateUserProfile>[0],
          "user_1",
          { email: "taken@example.com" },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 409,
    );

    await deleteUserAccount(
      fakeDb as unknown as Parameters<typeof deleteUserAccount>[0],
      "user_1",
    );
    assert.deepEqual(ops, ["findUser", "deleteTransactions", "deleteUser"]);
  });
});

describe("Bank account, category, tag, credit card & recurring services", () => {
  it("sets default bank account atomically and archives without deleting", async () => {
    const rows = [
      {
        id: "acc_1",
        userId: "user_1",
        bankName: "HDFC",
        holderName: "Asha",
        type: "SAVINGS" as const,
        last4: "1234",
        ifsc: "HDFC0001234",
        nickname: null,
        openingBalance: { toString: () => "5000" },
        isDefault: true,
        archivedAt: null as Date | null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "acc_2",
        userId: "user_1",
        bankName: "ICICI",
        holderName: "Asha",
        type: "SAVINGS" as const,
        last4: "5678",
        ifsc: "ICIC0001234",
        nickname: null,
        openingBalance: { toString: () => "1000" },
        isDefault: false,
        archivedAt: null as Date | null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const tx = {
      user: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          where.id === "user_1" ? { id: "user_1" } : null,
      },
      bankAccount: {
        findFirst: async ({
          where,
        }: {
          where: {
            id?: string;
            userId: string;
            ifsc?: string;
            last4?: string;
            archivedAt?: null;
          };
        }) =>
          rows.find(
            (r) =>
              (where.id === undefined || r.id === where.id) &&
              r.userId === where.userId &&
              (where.ifsc === undefined || r.ifsc === where.ifsc) &&
              (where.last4 === undefined || r.last4 === where.last4) &&
              (where.archivedAt === undefined ||
                r.archivedAt === where.archivedAt),
          ) ?? null,
        updateMany: async ({
          where,
          data,
        }: {
          where: {
            id?: string;
            userId: string;
            archivedAt?: null;
            isDefault?: boolean;
            NOT?: { id: string };
          };
          data: { isDefault?: boolean; archivedAt?: Date };
        }) => {
          let count = 0;
          for (const r of rows) {
            if (
              r.userId === where.userId &&
              (where.id === undefined || r.id === where.id) &&
              (where.archivedAt === undefined ||
                r.archivedAt === where.archivedAt) &&
              (where.isDefault === undefined || r.isDefault === where.isDefault) &&
              (!where.NOT || r.id !== where.NOT.id)
            ) {
              if (data.isDefault !== undefined) r.isDefault = data.isDefault;
              if (data.archivedAt !== undefined) r.archivedAt = data.archivedAt;
              count += 1;
            }
          }
          return { count };
        },
        create: async () => rows[0],
      },
    };

    const fakeDb = {
      $transaction: async <T>(fn: (client: typeof tx) => Promise<T>) => fn(tx),
    };

    await assert.rejects(
      () =>
        createBankAccount(
          fakeDb as unknown as Parameters<typeof createBankAccount>[0],
          "user_1",
          {
            bankName: "HDFC",
            holderName: "Asha",
            type: "SAVINGS",
            last4: "1234",
            ifsc: "HDFC0001234",
            openingBalance: "0",
            isDefault: false,
          },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 409,
    );

    const defaulted = await setDefaultBankAccount(
      fakeDb as unknown as Parameters<typeof setDefaultBankAccount>[0],
      "acc_2",
      "user_1",
    );
    assert.equal(defaulted.isDefault, true);
    assert.equal(rows[0].isDefault, false);
    assert.equal(rows[1].isDefault, true);

    const archived = await archiveBankAccount(
      fakeDb as unknown as Parameters<typeof archiveBankAccount>[0],
      "acc_2",
      "user_1",
    );
    assert.equal(archived.isDefault, false);
    assert.ok(archived.archivedAt instanceof Date);
  });

  it("prevents modifying or deleting built-in or foreign categories and tags", async () => {
    const fakeCategoryDb = {
      category: {
        findFirst: async () => null,
        deleteMany: async () => ({ count: 0 }),
      },
    };

    await assert.rejects(
      () =>
        updateCategory(
          fakeCategoryDb as unknown as Parameters<typeof updateCategory>[0],
          "sys_cat",
          "user_1",
          { name: "Renamed" },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );

    await assert.rejects(
      () =>
        deleteCategory(
          fakeCategoryDb as unknown as Parameters<typeof deleteCategory>[0],
          "sys_cat",
          "user_1",
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );

    const fakeTagDb = {
      user: { findUnique: async () => ({ id: "user_1" }) },
      tag: {
        findFirst: async () => ({ id: "tag_1" }),
        deleteMany: async () => ({ count: 0 }),
      },
    };

    await assert.rejects(
      () =>
        createTag(
          fakeTagDb as unknown as Parameters<typeof createTag>[0],
          "user_1",
          { name: "Travel" },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 409,
    );

    await assert.rejects(
      () =>
        deleteTag(
          fakeTagDb as unknown as Parameters<typeof deleteTag>[0],
          "tag_other",
          "user_1",
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );
  });

  it("validates credit cards, recurring expenses, and transactions schemas & services", async () => {
    assert.equal(
      createCreditCardSchema.safeParse({
        name: "HDFC Millennia",
        last4: "4242",
        creditLimit: "100000",
        dueDay: 15,
      }).success,
      true,
    );
    assert.equal(
      createCreditCardSchema.safeParse({
        name: "HDFC Millennia",
        last4: "1234567890124242",
        creditLimit: "100000",
        dueDay: 15,
      }).success,
      false,
    );

    assert.equal(
      createRecurringExpenseSchema.safeParse({
        name: "Rent",
        amount: "18000",
        bucket: "NEED",
        dueDay: 5,
        paymentMethod: "BANK",
        startMonth: "2026-12",
      }).success,
      true,
    );

    assert.equal(
      listTransactionsQuerySchema.safeParse({
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        type: "EXPENSE",
        page: "2",
        limit: "10",
        sortBy: "amount",
        sortOrder: "asc",
      }).success,
      true,
    );

    const fakeCardDb = {
      user: { findUnique: async () => ({ id: "user_1" }) },
      creditCard: {
        findFirst: async () => ({ id: "card_1" }),
        updateMany: async () => ({ count: 0 }),
      },
    };
    await assert.rejects(
      () =>
        createCreditCard(
          fakeCardDb as unknown as Parameters<typeof createCreditCard>[0],
          "user_1",
          {
            name: "Millennia",
            last4: "4242",
            creditLimit: "50000",
            outstanding: "0",
            dueDay: 10,
          },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 409,
    );
    await assert.rejects(
      () =>
        archiveCreditCard(
          fakeCardDb as unknown as Parameters<typeof archiveCreditCard>[0],
          "card_missing",
          "user_1",
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );

    const fakeRecurringDb = {
      recurringExpense: {
        updateMany: async () => ({ count: 0 }),
      },
    };
    await assert.rejects(
      () =>
        updateRecurringExpenseStatus(
          fakeRecurringDb as unknown as Parameters<
            typeof updateRecurringExpenseStatus
          >[0],
          "rec_1",
          "user_2",
          false,
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );

    const fakeTxnDb = {
      user: { findUnique: async () => ({ id: "user_1" }) },
      bankAccount: { findFirst: async () => null },
      creditCard: { findFirst: async () => null },
      category: { findFirst: async () => null },
      recurringExpense: { findFirst: async () => null },
      tag: { findMany: async () => [] },
      transaction: {
        count: async () => 0,
        findMany: async () => [],
      },
    };

    await assert.rejects(
      () =>
        createTransaction(
          fakeTxnDb as unknown as Parameters<typeof createTransaction>[0],
          "user_1",
          {
            title: "Coffee",
            amount: "250",
            type: "EXPENSE",
            date: "2026-12-10",
            bankAccountId: "foreign_acc",
            tags: [],
            source: "MANUAL",
          },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 404,
    );

    await assert.rejects(
      () =>
        listTransactions(
          fakeTxnDb as unknown as Parameters<typeof listTransactions>[0],
          "user_1",
          {
            startDate: "2026-12-20",
            endDate: "2026-12-01",
            page: 1,
            limit: 20,
            sortBy: "date",
            sortOrder: "desc",
          },
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 400,
    );
  });
});
