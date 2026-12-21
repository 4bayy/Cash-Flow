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
import { createTag, listTags } from "@/features/tag/services/tag.service";
import { createTagSchema } from "@/features/tag/types/tag.types";

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const tags = await listTags(prisma, auth.userId);
    return apiSuccess("Tags fetched successfully", tags, 200, {
      count: tags.length,
    });
  } catch (error) {
    return handleRouteError(error, "List tags error:");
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

  const validation = createTagSchema.safeParse(stripBodyUserId(bodyResult.data));
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const tag = await createTag(prisma, auth.userId, validation.data);
    return apiSuccess("Tag created successfully", tag, 201);
  } catch (error) {
    return handleRouteError(error, "Create tag error:", "Tag already exists");
  }
}
