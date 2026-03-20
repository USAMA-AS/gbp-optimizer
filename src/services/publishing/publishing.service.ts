/**
 * Publishing service.
 * Validates, publishes to Google, creates changelog, updates status.
 */

import type { ChangelogActionType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { logSecurityEvent } from "@/lib/security-logger";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { validateCanPublish, validatePublishEligibility } from "./publish-validation";
import { getPublishAdapter } from "./adapters";
import { createPublishChangelogEntry, toChangelogEntityType } from "./changelog.service";
import type { PublishContext } from "./types";
import { syncSingleLocation } from "@/services/locations/location-sync.service";

export interface PublishResultOutput {
  recommendationId: string;
  status: "published" | "failed";
  publishResult: "success" | "failed" | "pending" | "partially_applied";
  error?: string;
  changelogId?: string;
}

export async function publishRecommendation(
  recommendationId: string,
  userId: string
): Promise<PublishResultOutput> {
  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
    include: {
      location: {
        include: {
          businessAccount: { include: { googleConnection: true } },
          businessDescription: true,
        },
      },
    },
  });

  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  validateCanPublish(rec.status);

  const conn = rec.location.businessAccount.googleConnection;
  if (conn.status !== "active") {
    throw Errors.BadRequest("Google connection is not active. Reconnect to publish.");
  }

  const targetEntityType = rec.targetEntityType ?? rec.recommendationType;
  const locationName =
    conn.id && rec.location.businessAccount.externalAccountId && rec.location.externalLocationId
      ? `accounts/${rec.location.businessAccount.externalAccountId}/locations/${rec.location.externalLocationId}`
      : "";

  const ctx: PublishContext = {
    recommendationId: rec.id,
    locationId: rec.locationId,
    connectionId: conn.id,
    userId,
    targetEntityType,
    targetEntityId: rec.targetEntityId,
    currentValueJson: rec.currentValueJson,
    proposedValueJson: rec.proposedValueJson,
    locationName,
    accountExternalId: rec.location.businessAccount.externalAccountId,
    locationExternalId: rec.location.externalLocationId,
  };

  validatePublishEligibility({ targetEntityType, locationName });

  const adapter = getPublishAdapter(targetEntityType)!;
  const result = await adapter(ctx);

  const entityType = toChangelogEntityType(targetEntityType);
  const actionType: ChangelogActionType = "update";

  const changelogId = await createPublishChangelogEntry({
    locationId: rec.locationId,
    entityType,
    entityId: rec.targetEntityId,
    actionType,
    previousValueJson: rec.currentValueJson ?? rec.originalProposedValueJson,
    newValueJson: rec.proposedValueJson,
    recommendationId: rec.id,
    publishedByUserId: userId,
    publishResult: result.publishResult,
    publishError: result.error ?? null,
  });

  const newStatus = result.success ? "published" : "failed";

  await prisma.recommendation.update({
    where: { id: recommendationId },
    data: { status: newStatus },
  });

  logSecurityEvent({
    type: "PUBLISH_ATTEMPT",
    userId,
    resource: recommendationId,
    locationId: rec.locationId,
    publishResult: result.publishResult,
  });

  if (result.success) {
    await updateLocalEntity(rec, targetEntityType);
    try {
      await syncSingleLocation(rec.locationId, userId);
    } catch (e) {
      logger.warn("Post-publish sync failed", { locationId: rec.locationId, error: String(e) });
    }
  }

  logger.info("Publish attempt", {
    recommendationId,
    status: newStatus,
    publishResult: result.publishResult,
    error: result.error,
  });

  return {
    recommendationId,
    status: newStatus,
    publishResult: result.publishResult,
    error: result.error,
    changelogId,
  };
}

async function updateLocalEntity(
  rec: {
    targetEntityType: string | null;
    targetEntityId: string | null;
    locationId: string;
    proposedValueJson: unknown;
    location: { businessDescription: { id: string } | null };
  },
  targetEntityType: string
): Promise<void> {
  if (targetEntityType === "business_description" || targetEntityType === "description") {
    const proposed = rec.proposedValueJson as Record<string, unknown> | null;
    const text =
      proposed && typeof proposed.description === "string"
        ? proposed.description
        : proposed && typeof proposed.text === "string"
          ? proposed.text
          : proposed && typeof proposed.currentText === "string"
            ? proposed.currentText
            : null;
    if (text) {
      await prisma.businessDescription.upsert({
        where: { locationId: rec.locationId },
        update: { currentText: text, lastSyncedAt: new Date() },
        create: {
          locationId: rec.locationId,
          currentText: text,
          lastSyncedAt: new Date(),
        },
      });
    }
  }
}
