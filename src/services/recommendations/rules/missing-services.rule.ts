import type { RecommendationRule } from "../types";

const MIN_SERVICES = 3;
const ACTIVE = "active";

export const missingServicesRule: RecommendationRule = (input) => {
  const activeCount = input.services.filter((s) => s.status === ACTIVE).length;
  if (activeCount >= MIN_SERVICES) return null;

  return {
    recommendationType: "service",
    title: "Add more services",
    summary: `Profile lists ${activeCount} active service${activeCount === 1 ? "" : "s"}. Add at least ${MIN_SERVICES} to help customers understand what you offer.`,
    rationale:
      "Services help customers find your business for specific needs. Profiles with 3+ well-defined services typically see better engagement.",
    priority: activeCount === 0 ? "high" : "medium",
    estimatedImpact: "high",
    targetEntityType: "service",
    currentValueJson: { activeServiceCount: activeCount },
    proposedValueJson: { activeServiceCount: MIN_SERVICES },
  };
};
