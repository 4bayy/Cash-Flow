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
} from "@/features/shared/http";
import {
  deleteUserAccount,
  getUserProfile,
  updateUserProfile,
} from "@/features/user/services/user.service";
import { updateUserSchema } from "@/features/user/types/user.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "user ID");
  if (!parsedId.ok) return parsedId.response;

  if (parsedId.id !== auth.userId) {
    return apiError("User not found", 404);
  }

  try {
    const user = await getUserProfile(prisma, auth.userId);
    return apiSuccess("User profile fetched successfully", user);
  } catch (error) {
    return handleRouteError(error, "Get user by ID error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "user ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  if (parsedId.id !== auth.userId) {
    return apiError("User not found", 404);
  }

  const payload =
    typeof bodyResult.data === "object" && bodyResult.data !== null
      ? { ...(bodyResult.data as Record<string, unknown>) }
      : bodyResult.data;
  if (typeof payload === "object" && payload !== null) {
    delete (payload as Record<string, unknown>).userId;
  }

  const validation = updateUserSchema.safeParse(payload);
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const user = await updateUserProfile(prisma, auth.userId, validation.data);
    return apiSuccess("User profile updated successfully", user);
  } catch (error) {
    return handleRouteError(
      error,
      "Update user by ID error:",
      "A user with this email already exists",
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "user ID");
  if (!parsedId.ok) return parsedId.response;

  if (parsedId.id !== auth.userId) {
    return apiError("User not found", 404);
  }

  try {
    const deleted = await deleteUserAccount(prisma, auth.userId);
    return apiSuccess("User deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete user by ID error:");
  }
}
