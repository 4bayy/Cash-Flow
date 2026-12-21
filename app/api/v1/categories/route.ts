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
  createCategory,
  listCategories,
} from "@/features/category/services/category.service";
import { createCategorySchema } from "@/features/category/types/category.types";

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const categories = await listCategories(prisma, auth.userId);
    return apiSuccess("Categories fetched successfully", categories, 200, {
      count: categories.length,
    });
  } catch (error) {
    return handleRouteError(error, "List categories error:");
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

  const validation = createCategorySchema.safeParse(
    stripBodyUserId(bodyResult.data),
  );
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const category = await createCategory(prisma, auth.userId, validation.data);
    return apiSuccess("Category created successfully", category, 201);
  } catch (error) {
    return handleRouteError(
      error,
      "Create category error:",
      "Category already exists",
    );
  }
}
