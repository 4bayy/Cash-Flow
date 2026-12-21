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
import { updateRecurringExpenseStatus } from "@/features/recurring-expense/services/recurring-expense.service";
import { updateRecurringStatusSchema } from "@/features/recurring-expense/types/recurring-expense.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

  const validation = updateRecurringStatusSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const updated = await updateRecurringExpenseStatus(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data.isActive,
    );
    return apiSuccess("Recurring expense status updated successfully", updated);
  } catch (error) {
    return handleRouteError(error, "Update recurring expense status error:");
  }
}
