/**
 * Creates changelog entries for publish attempts.
 * Logs all attempts (success, failed, pending).
 */

import type { ChangelogEntityType, ChangelogActionType } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { ChangelogEntryInput } from "./types";

const RECOMMENDATION_TYPE_TO_ENTITY: Record<string, ChangelogEntityType> = {
  description: "business_description",
  business_description: "business_description",
  service: "service",
  post: "post",
  review_response: "review_response",
  attribute: "attribute",
  category: "category",
  media: "business_description",
  core_info: "business_description",
};

export function toChangelogEntityType(recommendationType: string): ChangelogEntityType {
  return RECOMMENDATION_TYPE_TO_ENTITY[recommendationType] ?? "business_description";
}

export async function createPublishChangelogEntry(
  input: ChangelogEntryInput
): Promise<string> {
  const created = await prisma.changeLog.create({
    data: {
      locationId: input.locationId,
      entityType: input.entityType,
      entityId: input.entityId,
      actionType: input.actionType,
      previousValueJson: input.previousValueJson as Prisma.InputJsonValue,
      newValueJson: input.newValueJson as Prisma.InputJsonValue,
      triggeredBy: "recommendation",
      recommendationId: input.recommendationId,
      publishedByUserId: input.publishedByUserId,
      publishedAt: new Date(),
      publishResult: input.publishResult,
      publishError: input.publishError ?? null,
    },
  });
  return created.id;
}
