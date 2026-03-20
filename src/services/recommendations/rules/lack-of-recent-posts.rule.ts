import type { RecommendationRule } from "../types";

const DAYS_WITHOUT_POST = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const lackOfRecentPostsRule: RecommendationRule = (input) => {
  const published = input.posts.filter((p) => p.publishStatus === "published" && p.publishedAt);
  const latestDate = published
    .map((p) => (p.publishedAt ? new Date(p.publishedAt).getTime() : 0))
    .reduce((a, b) => Math.max(a, b), 0);

  const daysSinceLastPost = latestDate
    ? (Date.now() - latestDate) / MS_PER_DAY
    : Infinity;

  if (daysSinceLastPost <= DAYS_WITHOUT_POST) return null;

  const lastPostDate = latestDate ? new Date(latestDate).toISOString().slice(0, 10) : null;

  return {
    recommendationType: "post",
    title: "Add recent posts",
    summary: `No post published in the last ${DAYS_WITHOUT_POST} days. Regular posts keep your profile fresh and engaging.`,
    rationale:
      "Google favors active profiles. Posting at least monthly helps maintain visibility and gives customers reasons to visit your profile.",
    priority: daysSinceLastPost > 90 ? "high" : "medium",
    estimatedImpact: "medium",
    targetEntityType: "post",
    currentValueJson: {
      daysSinceLastPost: Math.round(daysSinceLastPost),
      lastPostDate,
      publishedPostCount: published.length,
    },
    proposedValueJson: { maxDaysBetweenPosts: DAYS_WITHOUT_POST },
  };
};
