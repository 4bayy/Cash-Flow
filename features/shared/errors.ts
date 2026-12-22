import { NextResponse } from "next/server";

export class ServiceError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export function getPrismaErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  const code =
    "code" in error && typeof error.code === "string" ? error.code : undefined;

  if ("meta" in error && typeof error.meta === "object" && error.meta !== null) {
    const meta = error.meta;
    if ("code" in meta && typeof meta.code === "string") {
      return meta.code;
    }
  }

  return code;
}

export function handleRouteError(
  error: unknown,
  contextLabel: string,
  conflictMessage = "Resource already exists",
): NextResponse {
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.status },
    );
  }

  const code = getPrismaErrorCode(error);
  if (code === "P2002" || code === "23505") {
    return NextResponse.json(
      { success: false, message: conflictMessage },
      { status: 409 },
    );
  }

  if (code === "P2025") {
    return NextResponse.json(
      { success: false, message: "Resource not found" },
      { status: 404 },
    );
  }

  if (code === "P2003" || code === "23503") {
    return NextResponse.json(
      {
        success: false,
        message: "Cannot complete operation due to related records",
      },
      { status: 409 },
    );
  }

  console.error(contextLabel, code ?? "unknown");
  return NextResponse.json(
    { success: false, message: "Internal server error" },
    { status: 500 },
  );
}
