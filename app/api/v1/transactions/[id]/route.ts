import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/features/shared/errors";
import {
  apiError,
  apiSuccess,
  extractBodyUserId,
  parseJsonBody,
  parseRouteId,
  resolveRequestUserId,
  stripBodyUserId,
} from "@/features/shared/http";
import {
  deleteTransaction,
  getTransactionById,
  updateTransaction,
} from "@/features/transaction/services/transaction.service";
import { updateTransactionSchema } from "@/features/transaction/types/transaction.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "transaction ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const transaction = await getTransactionById(
      prisma,
      parsedId.id,
      auth.userId,
    );
    return apiSuccess("Transaction fetched successfully", transaction);
  } catch (error) {
    return handleRouteError(error, "Get transaction error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "transaction ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateTransactionSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const transaction = await updateTransaction(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Transaction updated successfully", transaction);
  } catch (error) {
    return handleRouteError(error, "Update transaction error:");
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "transaction ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const deleted = await deleteTransaction(prisma, parsedId.id, auth.userId);
    return apiSuccess("Transaction deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete transaction error:");
  }
}
