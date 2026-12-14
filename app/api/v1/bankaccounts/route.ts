import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createBankAccountSchema,
  getDatabaseErrorCode,
  idSchema,
  requireDevAuthGuard,
} from "@/features/accounts/schemas";
import {
  createBankAccount,
  listBankAccounts,
} from "@/features/accounts/service";

const listQuerySchema = z.object({
  // TEMP: replace query userId with the authenticated server session.
  userId: idSchema,
});

// export async function GET(req: NextRequest) {
//   const guardResponse = requireDevAuthGuard();
//   if (guardResponse) return guardResponse;

//   const parsed = listQuerySchema.safeParse({
//     userId: req.nextUrl.searchParams.get("userId") ?? "",
//   });
//   if (!parsed.success) {
//     return NextResponse.json(
//       {
//         error: "Invalid query parameters",
//         fields: parsed.error.flatten().fieldErrors,
//       },
//       { status: 400 },
//     );
//   }

//   try {
//     const accounts = await listBankAccounts(prisma, parsed.data.userId);
//     return NextResponse.json(
//       {
//         count: accounts.length,
//         accounts,
//       },
//       { status: 200 },
//     );
//   } catch (error) {
//     const code = getDatabaseErrorCode(error);
//     console.error("Failed to fetch bank accounts", code ?? "unknown");
//     return NextResponse.json(
//       { error: "Failed to fetch bank accounts" },
//       { status: 500 },
//     );
//   }


// ---------- Add Bank Account   -----

export async function POST(req: NextRequest) {

  const guardResponse = requireDevAuthGuard();
  if (guardResponse) return guardResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: "Request body must be valid JSON",
        fields: { body: ["Invalid JSON"] },
      },
      { status: 400 },
    );
  }

  const parsed = createBankAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request body",
        fields: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const account = await createBankAccount(prisma, parsed.data);
    if (!account) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ message:"Account Created" }, { status: 201 });
    
  } catch (error) {
    const code = getDatabaseErrorCode(error);
    if (code === "P2002" || code === "23505") {
      return NextResponse.json(
        { error: "A bank account with these details already exists" },
        { status: 409 },
      );
    }
    console.error("Failed to create bank account", code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to create bank account" },
      { status: 500 },
    );
  }
}
