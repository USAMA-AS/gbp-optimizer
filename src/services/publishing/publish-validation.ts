/**
 * Publish validation rules.
 * No direct publish without approval.
 * Failed status allows retry.
 * Validates eligibility before publish attempt.
 */

import type { RecommendationStatus } from "@prisma/client";
import { Errors } from "@/lib/errors";
import { getPublishAdapter } from "./adapters";

const PUBLISHABLE_STATUSES: RecommendationStatus[] = ["approved", "failed"];

export function validateCanPublish(status: RecommendationStatus): void {
  if (!PUBLISHABLE_STATUSES.includes(status)) {
    throw Errors.BadRequest(
      `Recommendation must be approved to publish. Current status: ${status}`
    );
  }
}

export function validatePublishEligibility(params: {
  targetEntityType: string;
  locationName: string;
}): void {
  const adapter = getPublishAdapter(params.targetEntityType);
  if (!adapter) {
    throw Errors.BadRequest(
      `No publish adapter for entity type: ${params.targetEntityType}. Cannot publish.`
    );
  }

  if (!params.locationName || !params.locationName.includes("accounts/")) {
    throw Errors.BadRequest(
      "Location external IDs are missing. Sync the location from Google first."
    );
  }
}
