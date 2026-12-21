import type { NextRequest } from "next/server";
import { idSchema } from "@/features/shared/validation";

/**
 * Resolves the authenticated user ID from the current request.
 *
 * Outside development this fails closed (returns null -> HTTP 401) until
 * the project's auth provider (Auth.js or Clerk) session lookup is wired here.
 */
export async function getAuthenticatedUserId(
  request: NextRequest,
): Promise<string | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const candidate =
    request.headers.get("x-user-id") ??
    request.nextUrl.searchParams.get("userId");

  if (!candidate) {
    return null;
  }

  const parsed = idSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}
