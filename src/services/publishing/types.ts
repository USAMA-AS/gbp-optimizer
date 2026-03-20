/**
 * Types for the publishing layer.
 */

import type { ChangelogEntityType, ChangelogActionType, PublishResult } from "@prisma/client";

export interface PublishContext {
  recommendationId: string;
  locationId: string;
  connectionId: string;
  userId: string;
  targetEntityType: string;
  targetEntityId: string | null;
  currentValueJson: unknown;
  proposedValueJson: unknown;
  locationName: string;
  accountExternalId: string;
  locationExternalId: string;
}

export interface PublishAttemptResult {
  success: boolean;
  publishResult: PublishResult;
  error?: string;
  externalId?: string;
}

export interface ChangelogEntryInput {
  locationId: string;
  entityType: ChangelogEntityType;
  entityId: string | null;
  actionType: ChangelogActionType;
  previousValueJson: unknown;
  newValueJson: unknown;
  recommendationId: string;
  publishedByUserId: string;
  publishResult: PublishResult;
  publishError?: string | null;
}

export type PublishAdapter = (
  ctx: PublishContext
) => Promise<PublishAttemptResult>;
