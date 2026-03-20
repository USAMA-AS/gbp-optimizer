import type { RecommendationRule } from "../types";

const MIN_PHOTOS = 3;

export const lowMediaCoverageRule: RecommendationRule = (input) => {
  const photoCount = input.photoAssets.length;
  if (photoCount >= MIN_PHOTOS) return null;

  return {
    recommendationType: "media",
    title: "Add more photos",
    summary: `Profile has ${photoCount} photo${photoCount === 1 ? "" : "s"}. Add at least ${MIN_PHOTOS} to make your profile more visually appealing and trustworthy.`,
    rationale:
      "Photos help customers recognize your business and understand what to expect. Profiles with multiple quality images tend to get more engagement and direction requests.",
    priority: photoCount === 0 ? "high" : "medium",
    estimatedImpact: "medium",
    targetEntityType: "photo_asset",
    currentValueJson: { photoCount },
    proposedValueJson: { minPhotoCount: MIN_PHOTOS },
  };
};
