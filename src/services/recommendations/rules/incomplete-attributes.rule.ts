import type { RecommendationRule } from "../types";

const COMMON_ATTRIBUTES = [
  "wheelchair_accessible",
  "accepts_credit_cards",
  "accepts_debit_cards",
  "wifi",
  "parking",
];
const MIN_COMMON_ATTRIBUTES = 2;

export const incompleteAttributesRule: RecommendationRule = (input) => {
  const attributeNames = new Set(
    input.attributes
      .filter((a) => a.attributeValue != null && a.attributeValue !== "")
      .map((a) => a.attributeName.toLowerCase())
  );

  const missing = COMMON_ATTRIBUTES.filter((name) => !attributeNames.has(name));
  if (missing.length <= COMMON_ATTRIBUTES.length - MIN_COMMON_ATTRIBUTES) return null;

  const filledCount = COMMON_ATTRIBUTES.filter((n) => attributeNames.has(n)).length;

  return {
    recommendationType: "attribute",
    title: "Complete business attributes",
    summary: `Only ${filledCount} of ${COMMON_ATTRIBUTES.length} common attributes are set. Add attributes like wheelchair access and payment options to help customers make decisions.`,
    rationale:
      "Attributes help customers quickly understand what to expect (e.g., accessibility, payment methods). Complete attribute profiles improve search relevance and user confidence.",
    priority: filledCount === 0 ? "medium" : "low",
    estimatedImpact: "medium",
    targetEntityType: "attribute",
    currentValueJson: {
      filledCount,
      totalCommon: COMMON_ATTRIBUTES.length,
      missing: missing.slice(0, 5),
    },
    proposedValueJson: { minFilled: MIN_COMMON_ATTRIBUTES, suggested: missing.slice(0, 3) },
  };
};
