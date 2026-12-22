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
  createBankAccount,
  listBankAccounts,
} from "@/features/bank-account/services/bank-account.service";
import { createBankAccountSchema } from "@/features/bank-account/types/bank-account.types";

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const accounts = await listBankAccounts(prisma, auth.userId);
    return apiSuccess("Bank accounts fetched successfully", accounts, 200, {
      count: accounts.length,
    });
  } catch (error) {
    return handleRouteError(error, "List bank accounts error:");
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

  const validation = createBankAccountSchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const account = await createBankAccount(prisma, auth.userId, validation.data);
    return apiSuccess("Bank account created successfully", account, 201);
  } catch (error) {
    return handleRouteError(
      error,
      "Create bank account error:",
      "A bank account with these details already exists",
    );
  }
}
