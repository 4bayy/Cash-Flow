import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { idSchema } from "./validation";

export function apiSuccess<T>(
  message: string,
  data?: T,
  status = 200,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    {
      success: true,
      message,
      ...(data !== undefined ? { data } : {}),
      ...extra,
    },
    { status },
  );
}

export function apiError(
  message: string,
  status: number,
  errors?: unknown,
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      message,
      ...(errors !== undefined ? { errors } : {}),
    },
    { status },
  );
}

export async function parseJsonBody(
  request: NextRequest,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: apiError("Request body must be valid JSON", 400),
    };
  }
}

/**
 * Resolves the caller's userId from the auth boundary (lib/auth.ts), with a
 * development-only fallback for callers that supply userId in the request body.
 */
export async function resolveRequestUserId(
  request: NextRequest,
  bodyUserId?: string,
): Promise<{ ok: true; userId: string } | { ok: false; response: NextResponse }> {
  const sessionUserId = await getAuthenticatedUserId(request);

  if (process.env.NODE_ENV !== "development") {
    if (!sessionUserId) {
      return { ok: false, response: apiError("Unauthorized", 401) };
    }
    return { ok: true, userId: sessionUserId };
  }

  if (bodyUserId !== undefined) {
    const parsedBodyUserId = idSchema.safeParse(bodyUserId);
    if (!parsedBodyUserId.success) {
      return {
        ok: false,
        response: apiError(
          "Validation failed",
          400,
          parsedBodyUserId.error.flatten(),
        ),
      };
    }

    if (sessionUserId && sessionUserId !== parsedBodyUserId.data) {
      return {
        ok: false,
        response: apiError("Authenticated user mismatch", 403),
      };
    }

    return { ok: true, userId: parsedBodyUserId.data };
  }

  if (!sessionUserId) {
    return { ok: false, response: apiError("Unauthorized", 401) };
  }

  return { ok: true, userId: sessionUserId };
}

export function extractBodyUserId(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("userId" in body)) {
    return undefined;
  }
  const value = (body as { userId: unknown }).userId;
  return typeof value === "string" ? value : "";
}

export function stripBodyUserId(body: unknown): unknown {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return body;
  }
  const copy = { ...(body as Record<string, unknown>) };
  delete copy.userId;
  return copy;
}

export function parseRouteId(
  rawId: string,
  label = "ID",
): { ok: true; id: string } | { ok: false; response: NextResponse } {
  const parsed = idSchema.safeParse(rawId);
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError(`Invalid ${label}`, 400, parsed.error.flatten()),
    };
  }
  return { ok: true, id: parsed.data };
}
