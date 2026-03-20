/**
 * Recommendation rule engine.
 * Runs all rules against location data and returns prioritized candidates.
 */

import type { RecommendationPriority } from "@prisma/client";
import type { LocationAnalysisInput, RecommendationCandidate, RecommendationRule } from "../types";
import { inconsistentCoreInfoRule } from "./inconsistent-core-info.rule";
import { incompleteAttributesRule } from "./incomplete-attributes.rule";
import { lackOfRecentPostsRule } from "./lack-of-recent-posts.rule";
import { lowMediaCoverageRule } from "./low-media-coverage.rule";
import { missingReviewResponsesRule } from "./missing-review-responses.rule";
import { missingSecondaryCategoriesRule } from "./missing-secondary-categories.rule";
import { missingServicesRule } from "./missing-services.rule";
import { weakDescriptionRule } from "./weak-description.rule";

const PRIORITY_ORDER: RecommendationPriority[] = ["critical", "high", "medium", "low"];

const RULES: RecommendationRule[] = [
  inconsistentCoreInfoRule,
  missingReviewResponsesRule,
  missingSecondaryCategoriesRule,
  missingServicesRule,
  weakDescriptionRule,
  lackOfRecentPostsRule,
  lowMediaCoverageRule,
  incompleteAttributesRule,
];

export function runAllRules(input: LocationAnalysisInput): RecommendationCandidate[] {
  const candidates: RecommendationCandidate[] = [];

  for (const rule of RULES) {
    try {
      const candidate = rule(input);
      if (candidate) candidates.push(candidate);
    } catch (e) {
      // Log but don't fail the whole run
      console.error("Recommendation rule error:", e);
    }
  }

  return sortByPriority(candidates);
}

function sortByPriority(candidates: RecommendationCandidate[]): RecommendationCandidate[] {
  return [...candidates].sort((a, b) => {
    const aIdx = PRIORITY_ORDER.indexOf(a.priority);
    const bIdx = PRIORITY_ORDER.indexOf(b.priority);
    if (aIdx !== bIdx) return aIdx - bIdx;
    return 0;
  });
}

export { RULES };
