import type { RecommendationRule } from "../types";

export const missingReviewResponsesRule: RecommendationRule = (input) => {
  const pendingCount = input.reviews.filter((r) => r.responseStatus === "pending").length;
  if (pendingCount === 0) return null;

  const total = input.reviews.length;

  return {
    recommendationType: "review_response",
    title: "Respond to pending reviews",
    summary: `${pendingCount} of ${total} review${total === 1 ? "" : "s"} ${total === 1 ? "has" : "have"} no response. Reply to build trust and show you value feedback.`,
    rationale:
      "Responding to reviews—especially negative ones—demonstrates customer commitment and can influence potential customers. Timely responses also signal an active business.",
    priority: pendingCount >= 3 ? "high" : "medium",
    estimatedImpact: "high",
    targetEntityType: "review",
    currentValueJson: { pendingCount, totalCount: total },
    proposedValueJson: { pendingCount: 0 },
  };
};
