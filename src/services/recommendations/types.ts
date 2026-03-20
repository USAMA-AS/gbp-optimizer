/**
 * Types for the recommendation rule engine.
 * Rules analyze location data and produce RecommendationCandidates.
 */

import type {
  RecommendationType,
  RecommendationPriority,
  EstimatedImpact,
} from "@prisma/client";

export interface LocationAnalysisInput {
  locationId: string;
  locationName: string;

  categories: { id: string; categoryName: string; isPrimary: boolean }[];
  services: { id: string; serviceName: string; status: string }[];
  businessDescription: { currentText: string | null } | null;
  posts: { id: string; publishStatus: string | null; publishedAt: Date | null }[];
  reviews: { id: string; responseStatus: string | null }[];
  photoAssets: { id: string }[];
  attributes: { id: string; attributeName: string; attributeValue: string | null }[];

  primaryPhone: string | null;
  websiteUrl: string | null;
  addressJson: unknown;
  hoursJson: unknown;
}

export interface RecommendationCandidate {
  recommendationType: RecommendationType;
  title: string;
  summary: string;
  rationale: string;
  priority: RecommendationPriority;
  estimatedImpact: EstimatedImpact;
  targetEntityType?: string;
  targetEntityId?: string;
  currentValueJson: Record<string, unknown>;
  proposedValueJson: Record<string, unknown>;
}

export type RecommendationRule = (
  input: LocationAnalysisInput
) => RecommendationCandidate | null;
