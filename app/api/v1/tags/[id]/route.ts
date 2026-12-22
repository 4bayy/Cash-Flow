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
  deleteTag,
  getTagById,
  updateTag,
} from "@/features/tag/services/tag.service";
import { updateTagSchema } from "@/features/tag/types/tag.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "tag ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const tag = await getTagById(prisma, parsedId.id, auth.userId);
    return apiSuccess("Tag fetched successfully", tag);
  } catch (error) {
    return handleRouteError(error, "Get tag error:");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedId = parseRouteId(id, "tag ID");
  if (!parsedId.ok) return parsedId.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const auth = await resolveRequestUserId(
    request,
    extractBodyUserId(bodyResult.data),
  );
  if (!auth.ok) return auth.response;

  const validation = updateTagSchema.safeParse(stripBodyUserId(bodyResult.data));
  if (!validation.success) {
    return apiError("Validation failed", 400, validation.error.flatten());
  }

  try {
    const tag = await updateTag(prisma, parsedId.id, auth.userId, validation.data);
    return apiSuccess("Tag updated successfully", tag);
  } catch (error) {
    return handleRouteError(error, "Update tag error:", "Tag already exists");
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const parsedId = parseRouteId(id, "tag ID");
  if (!parsedId.ok) return parsedId.response;

  try {
    const deleted = await deleteTag(prisma, parsedId.id, auth.userId);
    return apiSuccess("Tag deleted successfully", deleted);
  } catch (error) {
    return handleRouteError(error, "Delete tag error:");
  }
}
