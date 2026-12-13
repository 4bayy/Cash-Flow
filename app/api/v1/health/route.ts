import { NextResponse } from "next/server";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        success: false,
        message: "DATABASE_URL is not configured",
      },
      { status: 503 },
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.$connect();

    return NextResponse.json({
      success: true,
      message: "Database connected successfully",
    });
  } catch (error) {
    console.error(
      "Database connection failed",
      error instanceof Error ? error.name : "Unknown error",
    );

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 503 },
    );
  }
}