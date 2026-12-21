import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/features/shared/errors";
import {
  apiError,
  apiSuccess,
  extractBodyUserId,
  parseRouteId,
  resolveRequestUserId,
} from "@/features/shared/http";
import { setDefaultBankAccount } from "@/features/bank-account/services/bank-account.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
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
    const account = await setDefaultBankAccount(
      prisma,
      parsedId.id,
      auth.userId,
    );
    return apiSuccess("Default bank account updated successfully", account);
  } catch (error) {
    return handleRouteError(error, "Set default bank account error:");
  }
}
