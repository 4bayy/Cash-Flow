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
  deleteRecurringExpense,
  getRecurringExpenseById,
  updateRecurringExpense,
} from "@/features/recurring-expense/services/recurring-expense.service";
import { updateRecurringExpenseSchema } from "@/features/recurring-expense/types/recurring-expense.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "recurring expense ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const item = await getRecurringExpenseById(
      prisma,
      parsedId.id,
      auth.userId,
    );
    return apiSuccess("Recurring expense fetched successfully", item);
  } catch (error) {
    return handleRouteError(error, "Get recurring expense error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "recurring expense ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateRecurringExpenseSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const updated = await updateRecurringExpense(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Recurring expense updated successfully", updated);
  } catch (error) {
    return handleRouteError(error, "Update recurring expense error:");
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "recurring expense ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const deleted = await deleteRecurringExpense(
      prisma,
      parsedId.id,
      auth.userId,
    );
    return apiSuccess("Recurring expense deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete recurring expense error:");
  }
}
