import type { RecommendationRule } from "../types";

const MIN_DESCRIPTION_LENGTH = 100;

export const weakDescriptionRule: RecommendationRule = (input) => {
  const text = input.businessDescription?.currentText?.trim() ?? "";
  const length = text.length;
  if (length >= MIN_DESCRIPTION_LENGTH) return null;

  return {
    recommendationType: "description",
    title: "Strengthen business description",
    summary: `Description is ${length} character${length === 1 ? "" : "s"} (${MIN_DESCRIPTION_LENGTH}+ recommended). Expand it to better communicate your value.`,
    rationale:
      "A clear, detailed business description helps potential customers understand your offering and improves your profile's relevance in search results.",
    priority: length === 0 ? "high" : "medium",
    estimatedImpact: "high",
    targetEntityType: "business_description",
    currentValueJson: { characterCount: length, preview: text.slice(0, 50) },
    proposedValueJson: { minCharacterCount: MIN_DESCRIPTION_LENGTH },
  };
};
