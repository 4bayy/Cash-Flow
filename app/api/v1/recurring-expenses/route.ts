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
  createRecurringExpense,
  listRecurringExpenses,
} from "@/features/recurring-expense/services/recurring-expense.service";
import { createRecurringExpenseSchema } from "@/features/recurring-expense/types/recurring-expense.types";

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const isActiveParam = request.nextUrl.searchParams.get("isActive");
  let isActive: boolean | undefined;
  if (isActiveParam !== null) {
    if (isActiveParam === "true") isActive = true;
    else if (isActiveParam === "false") isActive = false;
    else {
      return apiError("isActive query parameter must be true or false", 400);
    }
  }

  try {
    const items = await listRecurringExpenses(prisma, auth.userId, isActive);
    return apiSuccess("Recurring expenses fetched successfully", items, 200, {
      count: items.length,
    });
  } catch (error) {
    return handleRouteError(error, "List recurring expenses error:");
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

  const validation = createRecurringExpenseSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const created = await createRecurringExpense(
      prisma,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Recurring expense created successfully", created, 201);
  } catch (error) {
    return handleRouteError(error, "Create recurring expense error:");
  }
}
