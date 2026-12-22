import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/features/shared/errors";
import {
  apiError,
  apiSuccess,
  extractBodyUserId,
  parseJsonBody,
  resolveRequestUserId,
} from "@/features/shared/http";
import {
  createUser,
  deleteUserAccount,
  getUserProfile,
  updateUserProfile,
} from "@/features/user/services/user.service";
import {
  createUserSchema,
  updateUserSchema,
} from "@/features/user/types/user.types";

export async function POST(request: NextRequest) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const validation = createUserSchema.safeParse(bodyResult.data);
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const user = await createUser(prisma, validation.data);
    return apiSuccess("User created successfully", user, 201);
  } catch (error) {
    return handleRouteError(
      error,
      "Create user error:",
      "A user with this email already exists",
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const user = await getUserProfile(prisma, auth.userId);
    return apiSuccess("User profile fetched successfully", user);
  } catch (error) {
    return handleRouteError(error, "Get user profile error:");
  }
}

export async function PATCH(request: NextRequest) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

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
      "Update user profile error:",
      "A user with this email already exists",
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const deleted = await deleteUserAccount(prisma, auth.userId);
    return apiSuccess("User deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete user error:");
  }
}
