import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/features/shared/errors";
import {
  apiError,
  apiSuccess,
  extractBodyUserId,
  parseJsonBody,
  resolveRequestUserId,
  stripBodyUserId,
} from "@/features/shared/http";
import {
  createTransaction,
  listTransactions,
} from "@/features/transaction/services/transaction.service";
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
} from "@/features/transaction/types/transaction.types";

export async function POST(request: NextRequest) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = createTransactionSchema.safeParse({
    ...(stripBodyUserId(bodyResult.data) as Record<string, unknown>),
    type: "EXPENSE",
    source: "MANUAL",
  });
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const expense = await createTransaction(
      prisma,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Expense created successfully", expense, 201);
  } catch (error) {
    return handleRouteError(error, "Create expense error:");
  }
}

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const validation = listTransactionsQuerySchema.safeParse({
    type: "EXPENSE",
    source: "MANUAL",
    ...(sp.get("startDate") ? { startDate: sp.get("startDate") } : {}),
    ...(sp.get("endDate") ? { endDate: sp.get("endDate") } : {}),
    ...(sp.get("categoryId") ? { categoryId: sp.get("categoryId") } : {}),
    ...(sp.get("page") ? { page: sp.get("page") } : {}),
    ...(sp.get("limit") ? { limit: sp.get("limit") } : {}),
    ...(sp.get("sortBy") ? { sortBy: sp.get("sortBy") } : {}),
    ...(sp.get("sortOrder") ? { sortOrder: sp.get("sortOrder") } : {}),
  });
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const result = await listTransactions(prisma, auth.userId, validation.data);
    const totalExpenses = result.items.reduce(
      (total, item) => total + Number(item.amount),
      0,
    );

    return apiSuccess("Expenses fetched successfully", result.items, 200, {
      count: result.items.length,
      totalExpenses,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleRouteError(error, "List expenses error:");
  }
}
