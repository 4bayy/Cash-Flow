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
  createCreditCard,
  listCreditCards,
} from "@/features/credit-card/services/credit-card.service";
import { createCreditCardSchema } from "@/features/credit-card/types/credit-card.types";

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const cards = await listCreditCards(prisma, auth.userId);
    return apiSuccess("Credit cards fetched successfully", cards, 200, {
      count: cards.length,
    });
  } catch (error) {
    return handleRouteError(error, "List credit cards error:");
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

  const validation = createCreditCardSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const card = await createCreditCard(prisma, auth.userId, validation.data);
    return apiSuccess("Credit card created successfully", card, 201);
  } catch (error) {
    return handleRouteError(
      error,
      "Create credit card error:",
      "A credit card with these details already exists",
    );
  }
}
