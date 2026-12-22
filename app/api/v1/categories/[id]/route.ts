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
  stripBodyUserId,
} from "@/features/shared/http";
import {
  deleteCategory,
  getCategoryById,
  updateCategory,
} from "@/features/category/services/category.service";
import { updateCategorySchema } from "@/features/category/types/category.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "category ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const category = await getCategoryById(prisma, parsedId.id, auth.userId);
    return apiSuccess("Category fetched successfully", category);
  } catch (error) {
    return handleRouteError(error, "Get category error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "category ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateCategorySchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const category = await updateCategory(
      prisma,
      parsedId.id,
      auth.userId,
      validation.data,
    );
    return apiSuccess("Category updated successfully", category);
  } catch (error) {
    return handleRouteError(
      error,
      "Update category error:",
      "Category already exists",
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "category ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const deleted = await deleteCategory(prisma, parsedId.id, auth.userId);
    return apiSuccess("Category deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete category error:");
  }
}
