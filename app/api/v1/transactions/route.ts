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

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const rawQuery: Record<string, string> = {};
  for (const key of [
    "startDate",
    "endDate",
    "categoryId",
    "type",
    "bankAccountId",
    "creditCardId",
    "source",
    "search",
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]) {
    const val = sp.get(key);
    if (val !== null && val !== "") {
      rawQuery[key] = val;
    }
  }

  const validation = listTransactionsQuerySchema.safeParse(rawQuery);
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const result = await listTransactions(prisma, auth.userId, validation.data);
    return apiSuccess("Transactions fetched successfully", result.items, 200, {
      pagination: result.pagination,
    });
  } catch (error) {
    return handleRouteError(error, "List transactions error:");
  }
}

export async function POST(request: NextRequest) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = createTransactionSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const transaction = await createTransaction(
      prisma,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Transaction created successfully", transaction, 201);
  } catch (error) {
    return handleRouteError(error, "Create transaction error:");
  }
}
