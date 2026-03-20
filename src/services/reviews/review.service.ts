import { prisma } from "@/lib/db";
import type { ResponseStatus } from "@prisma/client";

export interface ListReviewsFilters {
  responseStatus?: ResponseStatus;
  rating?: number;
  ratingMin?: number;
  ratingMax?: number;
  dateFrom?: string;
  dateTo?: string;
  sentimentMin?: number;
  sentimentMax?: number;
}

export async function listReviews(
  locationId: string,
  filters?: ListReviewsFilters
) {
  const where: Record<string, unknown> = { locationId };

  if (filters?.responseStatus) where.responseStatus = filters.responseStatus;
  if (filters?.rating != null && filters?.ratingMin == null && filters?.ratingMax == null) {
    where.rating = filters.rating;
  } else if (filters?.ratingMin != null || filters?.ratingMax != null) {
    where.rating = {};
    if (filters.ratingMin != null) {
      (where.rating as Record<string, number>).gte = filters.ratingMin;
    }
    if (filters.ratingMax != null) {
      (where.rating as Record<string, number>).lte = filters.ratingMax;
    }
  }
  if (filters?.dateFrom || filters?.dateTo) {
    where.reviewDate = {};
    if (filters.dateFrom) {
      (where.reviewDate as Record<string, Date>).gte = new Date(filters.dateFrom);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      (where.reviewDate as Record<string, Date>).lte = to;
    }
  }
  if (filters?.sentimentMin != null || filters?.sentimentMax != null) {
    where.sentimentScore = {};
    if (filters.sentimentMin != null) {
      (where.sentimentScore as Record<string, number>).gte = filters.sentimentMin;
    }
    if (filters.sentimentMax != null) {
      (where.sentimentScore as Record<string, number>).lte = filters.sentimentMax;
    }
  }

  return prisma.review.findMany({
    where,
    orderBy: [
      { responseStatus: "asc" },
      { reviewDate: "desc" },
      { createdAt: "desc" },
    ],
    select: {
      id: true,
      reviewerName: true,
      rating: true,
      reviewText: true,
      reviewDate: true,
      responseStatus: true,
      responseText: true,
      respondedAt: true,
      sentimentScore: true,
      _count: { select: { drafts: true } },
    },
  });
}

export async function getReviewById(reviewId: string, userId: string) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: {
      location: {
        select: {
          id: true,
          locationName: true,
          businessAccount: { select: { accountName: true } } },
      },
      drafts: {
        orderBy: { createdAt: "desc" },
        include: {
          editedByUser: { select: { id: true, name: true, email: true } },
          approvedByUser: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });
  if (!review) return null;
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(review.locationId, userId);
  return review;
}
