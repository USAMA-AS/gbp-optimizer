/**
 * Loads additional context for AI prompts: recent reviews, posts, profile stats.
 * Used to enrich prompts with business activity and consistency signals.
 */

import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";

const RECENT_REVIEWS_LIMIT = 5;
const RECENT_POSTS_LIMIT = 5;

export interface RecentReviewSample {
  rating: number | null;
  reviewText: string | null;
  responseStatus: string | null;
}

export interface RecentPostSample {
  title: string | null;
  postType: string | null;
}

export interface RecentProfileData {
  recentReviews: RecentReviewSample[];
  recentPosts: RecentPostSample[];
  reviewCount: number;
  respondedCount: number;
  postCount: number;
  publishedPostCount: number;
}

export async function loadRecentProfileData(
  locationId: string,
  userId: string
): Promise<RecentProfileData | null> {
  await requireLocationForUser(locationId, userId);

  const [reviews, posts, reviewCounts, postCounts] = await Promise.all([
    prisma.review.findMany({
      where: { locationId },
      orderBy: { reviewDate: "desc" },
      take: RECENT_REVIEWS_LIMIT,
      select: {
        rating: true,
        reviewText: true,
        responseStatus: true,
      },
    }),
    prisma.post.findMany({
      where: { locationId },
      orderBy: { createdAt: "desc" },
      take: RECENT_POSTS_LIMIT,
      select: {
        title: true,
        postType: true,
      },
    }),
    prisma.review
      .groupBy({
        by: ["responseStatus"],
        where: { locationId },
        _count: true,
      })
      .then((r) =>
        r.reduce(
          (acc, row) => {
            acc.total += row._count;
            if (row.responseStatus === "responded") acc.responded += row._count;
            return acc;
          },
          { total: 0, responded: 0 }
        )
      ),
    prisma.post
      .groupBy({
        by: ["publishStatus"],
        where: { locationId },
        _count: true,
      })
      .then((r) =>
        r.reduce(
          (acc, row) => {
            acc.total += row._count;
            if (row.publishStatus === "published") acc.published += row._count;
            return acc;
          },
          { total: 0, published: 0 }
        )
      ),
  ]);

  return {
    recentReviews: reviews,
    recentPosts: posts,
    reviewCount: reviewCounts.total,
    respondedCount: reviewCounts.responded,
    postCount: postCounts.total,
    publishedPostCount: postCounts.published,
  };
}
