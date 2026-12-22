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
  archiveCreditCard,
  getCreditCardById,
  updateCreditCard,
} from "@/features/credit-card/services/credit-card.service";
import { updateCreditCardSchema } from "@/features/credit-card/types/credit-card.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "credit card ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const card = await getCreditCardById(prisma, parsedId.id, auth.userId);
    return apiSuccess("Credit card fetched successfully", card);
  } catch (error) {
    return handleRouteError(error, "Get credit card error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "credit card ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateCreditCardSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const card = await updateCreditCard(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Credit card updated successfully", card);
  } catch (error) {
    return handleRouteError(
      error,
      "Update credit card error:",
      "A credit card with these details already exists",
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "credit card ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const archived = await archiveCreditCard(prisma, parsedId.id, auth.userId);
    return apiSuccess("Credit card deleted successfully", archived);
  } catch (error) {
    return handleRouteError(error, "Delete credit card error:");
  }
}
