import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  deleteBankAccountBodySchema,
  getDatabaseErrorCode,
  idSchema,
  requireDevAuthGuard,
} from "@/features/accounts/schemas";
import {
  archiveBankAccount,
  getBankAccountById,
} from "@/features/accounts/service";

const querySchema = z.object({
  // TEMP: replace query userId with the authenticated server session.
  userId: idSchema,
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ---- ---------- Get  All bank accounts by ID ----------
export async function GET(request: NextRequest, { params }: RouteContext) {

  const guardResponse = requireDevAuthGuard();
  if (guardResponse) return guardResponse;

   const { id: userId } = await params;
   console.log("Account ID:", userId);


  if (!userId) {
    return NextResponse.json(
      {
        error: "Invalid User  account id",
      },
      { status: 400 },
    );
  }
  try {
    const account = await  prisma.$executeRaw`
    SELECT
    "id",
    "userId",
    "bankName",
    "holderName",
    "type",
    "last4",
    "ifsc",
    "nickname",
    "openingBalance"::text AS "openingBalance",
    "isDefault",
    "createdAt",
    "updatedAt"
    FROM "BankAccount"
    WHERE "userId" =  ${userId};
    `
    if (!account) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ account }, { status: 200 });
  } catch (error) {
    const code = getDatabaseErrorCode(error);
    console.error("Failed to fetch bank account", code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to fetch bank account" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const guardResponse = requireDevAuthGuard();
  if (guardResponse) return guardResponse;

  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      {
        error: "Invalid bank account id",
        fields: { id: parsedId.error.flatten().formErrors },
      },
      { status: 400 },
    );
  }

  const queryUserId = request.nextUrl.searchParams.get("userId");
  let bodyUserId: string | undefined;

  const rawBody = await request.text();
  if (rawBody.trim().length > 0) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        {
          error: "Request body must be valid JSON",
          fields: { body: ["Invalid JSON"] },
        },
        { status: 400 },
      );
    }

    const parsedBody = deleteBankAccountBodySchema.safeParse(parsedJson);
    if (!parsedBody.success) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          fields: parsedBody.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }
    bodyUserId = parsedBody.data.userId;
  }

  if (queryUserId !== null && bodyUserId !== undefined && queryUserId.trim() !== bodyUserId) {
    return NextResponse.json(
      {
        error: "Conflicting userId in query and body",
        fields: { userId: ["Query and body userId must match"] },
      },
      { status: 400 },
    );
  }

  const parsedUserId = idSchema.safeParse(queryUserId ?? bodyUserId ?? "");
  if (!parsedUserId.success) {
    return NextResponse.json(
      {
        error: "Valid userId is required",
        fields: { userId: parsedUserId.error.flatten().formErrors },
      },
      { status: 400 },
    );
  }

  try {
    const account = await archiveBankAccount(
      prisma,
      parsedId.data,
      parsedUserId.data,
    );
    if (!account) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        account,
      },
      { status: 200 },
    );
  } catch (error) {
    const code = getDatabaseErrorCode(error);
    console.error("Failed to archive bank account", code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to delete bank account" },
      { status: 500 },
    );
  }
}