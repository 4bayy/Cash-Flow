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
  archiveBankAccount,
  getBankAccountById,
  updateBankAccount,
} from "@/features/bank-account/services/bank-account.service";
import { updateBankAccountSchema } from "@/features/bank-account/types/bank-account.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "bank account ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const account = await getBankAccountById(prisma, parsedId.id, auth.userId);
    return apiSuccess("Bank account fetched successfully", account);
  } catch (error) {
    return handleRouteError(error, "Get bank account error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "bank account ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateBankAccountSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const account = await updateBankAccount(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Bank account updated successfully", account);
  } catch (error) {
    return handleRouteError(
      error,
      "Update bank account error:",
      "A bank account with these details already exists",
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "bank account ID");
  if (!parsedId.ok) return parsedId.response;

  let bodyUserId: string | undefined;
  const rawBody = await request.text();
  if (rawBody.trim().length > 0) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return apiError("Request body must be valid JSON", 400);
    }
    bodyUserId = extractBodyUserId(parsedJson);
  }

  const auth = await resolveRequestUserId(request, bodyUserId);
  if (!auth.ok) return auth.response;

  try {
    const account = await archiveBankAccount(prisma, parsedId.id, auth.userId);
    return apiSuccess("Bank account deleted successfully", account);
  } catch (error) {
    return handleRouteError(error, "Delete bank account error:");
  }
}
