import type { RecommendationRule } from "../types";

const MIN_SECONDARY_CATEGORIES = 2;

export const missingSecondaryCategoriesRule: RecommendationRule = (input) => {
  const secondaryCount = input.categories.filter((c) => !c.isPrimary).length;
  if (secondaryCount >= MIN_SECONDARY_CATEGORIES) return null;

  const current = secondaryCount;
  const proposed = MIN_SECONDARY_CATEGORIES;

  return {
    recommendationType: "category",
    title: "Add secondary categories",
    summary: `Profile has ${current} secondary categor${current === 1 ? "y" : "ies"}. Add at least ${proposed} to improve discoverability in search.`,
    rationale:
      "Secondary categories help Google understand your business and surface your profile for more relevant searches. Locations with 2+ secondary categories tend to perform better.",
    priority: current === 0 ? "high" : "medium",
    estimatedImpact: "high",
    targetEntityType: "category",
    currentValueJson: { secondaryCategoryCount: current },
    proposedValueJson: { secondaryCategoryCount: proposed },
  };
};
