/**
 * Recommendation generation service.
 * Runs rule engine and persists recommendations.
 */

import type { RecommendationStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { recommendationRepository } from "./recommendation.repository";
import { runAllRules } from "./rules";
import { loadLocationAnalysisInput, requireLocationForUser } from "./analysis-data-loader";
import { logger } from "@/lib/logger";

const REGENERATE_STATUSES: RecommendationStatus[] = ["new", "drafted"];

export interface GenerationResult {
  created: number;
  deleted: number;
}

export async function generateRecommendationsForLocation(
  locationId: string,
  userId: string
): Promise<GenerationResult> {
  await requireLocationForUser(locationId, userId);

  const input = await loadLocationAnalysisInput(locationId, userId);
  if (!input) {
    throw new Error("Location not found or access denied");
  }

  // Remove existing new/drafted recommendations before regenerating
  const deleted = await recommendationRepository.deleteManyByLocationAndStatus(
    locationId,
    REGENERATE_STATUSES
  );

  const candidates = runAllRules(input);
  let created = 0;

  for (const c of candidates) {
    await recommendationRepository.create({
      locationId,
      recommendationType: c.recommendationType,
      title: c.title,
      summary: c.summary,
      rationale: c.rationale,
      priority: c.priority,
      estimatedImpact: c.estimatedImpact,
      targetEntityType: c.targetEntityType ?? null,
      targetEntityId: c.targetEntityId ?? null,
      currentValueJson: c.currentValueJson as Prisma.InputJsonValue,
      proposedValueJson: c.proposedValueJson as Prisma.InputJsonValue,
      status: "new",
    });
    created++;
  }

  logger.info("Generated recommendations", {
    locationId,
    created,
    deleted: deleted.count,
  });

  return { created, deleted: deleted.count };
}
