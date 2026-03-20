import { prisma } from "@/lib/db";
import type {
  CoreBusinessInfoPayload,
  DashboardPayload,
  ProfileHealthCard,
} from "@/types/api";
import type {
  ChangelogEntityType,
  ChangelogActionType,
  PublishStatus,
  RecommendationPriority,
  RecommendationStatus,
} from "@prisma/client";

const PENDING_RECOMMENDATION_STATUSES: RecommendationStatus[] = [
  "new",
  "drafted",
  "needs_review",
];

const PENDING_POST_STATUSES: PublishStatus[] = ["draft", "needs_review"];

const PRIORITY_WEIGHT: Record<RecommendationPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function toIsoDateString(d: Date): string {
  // db.Date in Postgres serializes as midnight UTC; keep YYYY-MM-DD stable.
  return d.toISOString().slice(0, 10);
}

function toIsoDateTimeString(d: Date): string {
  return d.toISOString();
}

export async function getLocationDashboard(
  userId: string,
  locationId: string
): Promise<DashboardPayload | null> {
  const location = await prisma.location.findFirst({
    where: {
      id: locationId,
      businessAccount: { googleConnection: { userId } },
    },
    select: {
      id: true,
      locationName: true,
      status: true,
      lastSyncedAt: true,
      syncStatus: true,
      syncError: true,
      primaryPhone: true,
      websiteUrl: true,
      addressJson: true,
      hoursJson: true,
      locationType: true,
      businessAccount: {
        select: {
          accountName: true,
          googleConnection: { select: { status: true } },
        },
      },
      businessDescription: {
        select: { currentText: true },
      },
      categories: {
        select: { categoryName: true, isPrimary: true },
      },
      attributes: { take: 1, select: { id: true } },
    },
  });

  if (!location) return null;

  const [
    latestAudit,
    latestPerformance,
    servicesCount,
    reviewsAgg,
    unrespondedReviewsCount,
    postsDraftOrReviewCount,
    pendingRecommendationsCount,
    pendingReviewsSample,
    topServices,
    topDraftPosts,
    pendingRecommendationsSample,
    recentChanges,
    publishedRecCount,
    failedRecCount,
  ] = await Promise.all([
    prisma.auditScore.findFirst({
      where: { locationId: location.id },
      orderBy: { auditDate: "desc" },
      select: {
        auditDate: true,
        overallScore: true,
        completenessScore: true,
        categoryScore: true,
        serviceScore: true,
        contentScore: true,
        mediaScore: true,
        reviewScore: true,
        engagementScore: true,
        attributeScore: true,
        notesJson: true,
      },
    }),
    prisma.performanceSnapshot.findFirst({
      where: { locationId: location.id },
      orderBy: { snapshotDate: "desc" },
      select: {
        snapshotDate: true,
        calls: true,
        websiteClicks: true,
        directionRequests: true,
        profileViews: true,
        photoViews: true,
      },
    }),
    prisma.service.count({
      where: { locationId: location.id, status: "active" },
    }),
    prisma.review.aggregate({
      where: { locationId: location.id },
      _avg: { rating: true },
    }),
    prisma.review.count({
      where: { locationId: location.id, responseStatus: "pending" },
    }),
    prisma.post.count({
      where: { locationId: location.id, publishStatus: { in: PENDING_POST_STATUSES } },
    }),
    prisma.recommendation.count({
      where: { locationId: location.id, status: { in: PENDING_RECOMMENDATION_STATUSES } },
    }),
    prisma.review.findMany({
      where: { locationId: location.id, responseStatus: "pending" },
      orderBy: [{ reviewDate: "desc" }, { createdAt: "desc" }],
      take: 3,
      select: {
        id: true,
        reviewerName: true,
        rating: true,
        reviewDate: true,
        reviewText: true,
      },
    }),
    prisma.service.findMany({
      where: { locationId: location.id, status: "active" },
      orderBy: [{ displayOrder: "asc" }, { serviceName: "asc" }],
      take: 5,
      select: { id: true, serviceName: true, categoryGroup: true, status: true },
    }),
    prisma.post.findMany({
      where: { locationId: location.id, publishStatus: { in: PENDING_POST_STATUSES } },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, title: true, publishStatus: true, createdAt: true },
    }),
    prisma.recommendation.findMany({
      where: { locationId: location.id, status: { in: PENDING_RECOMMENDATION_STATUSES } },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        recommendationType: true,
        priority: true,
        status: true,
      },
    }),
    prisma.changeLog.findMany({
      where: { locationId: location.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        createdAt: true,
        entityType: true,
        actionType: true,
        recommendation: { select: { title: true } },
      },
    }),
    prisma.recommendation.count({
      where: { locationId: location.id, status: "published" },
    }),
    prisma.recommendation.count({
      where: { locationId: location.id, status: "failed" },
    }),
  ]);

  const healthCards: ProfileHealthCard[] = [
    { key: "completeness", label: "Completeness", score: latestAudit?.completenessScore ?? null },
    { key: "category", label: "Category", score: latestAudit?.categoryScore ?? null },
    { key: "service", label: "Services", score: latestAudit?.serviceScore ?? null },
    { key: "content", label: "Content", score: latestAudit?.contentScore ?? null },
    { key: "media", label: "Media", score: latestAudit?.mediaScore ?? null },
    { key: "review", label: "Reviews", score: latestAudit?.reviewScore ?? null },
    { key: "engagement", label: "Engagement", score: latestAudit?.engagementScore ?? null },
    { key: "attributes", label: "Attributes", score: latestAudit?.attributeScore ?? null },
  ];

  const addressJson = location.addressJson as
    | { addressLines?: string[]; locality?: string; administrativeArea?: string; postalCode?: string }
    | null;
  const byLines = addressJson?.addressLines?.join(", ");
  const byParts = [
    addressJson?.locality,
    addressJson?.administrativeArea,
    addressJson?.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  const addressFormatted = byLines
    ? byLines
    : byParts
      ? byParts
      : null;

  const descText = location.businessDescription?.currentText?.trim();
  const descriptionPreview =
    descText && descText.length > 0
      ? descText.length > 120
        ? descText.slice(0, 120) + "…"
        : descText
      : null;

  const primaryCategory =
    location.categories.find((c) => c.isPrimary)?.categoryName ??
    location.categories[0]?.categoryName ??
    null;
  const categoriesSummary =
    location.categories.length > 0
      ? location.categories.map((c) => c.categoryName).join(", ")
      : null;

  const coreBusinessInfo: CoreBusinessInfoPayload = {
    primaryPhone: location.primaryPhone,
    websiteUrl: location.websiteUrl,
    addressFormatted,
    descriptionPreview,
    hasHours: !!location.hoursJson,
    hasAttributes: location.attributes.length > 0,
    locationType: location.locationType ?? null,
    categoriesSummary,
  };

  const totalReviewsCount = await prisma.review.count({ where: { locationId: location.id } });
  const respondedReviewsCount = Math.max(
    0,
    totalReviewsCount - (unrespondedReviewsCount ?? 0)
  );

  const draftOrReviewPostsCount = postsDraftOrReviewCount ?? 0;
  const completionPct =
    typeof latestAudit?.completenessScore === "number"
      ? latestAudit.completenessScore
      : 0;

  const pendingCount =
    (pendingRecommendationsCount ?? 0) + (draftOrReviewPostsCount ?? 0);

  const topRecommendations = pendingRecommendationsSample
    .slice()
    .sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority])
    .slice(0, 3);

  const payload: DashboardPayload = {
    overview: {
      name: location.locationName,
      accountName: location.businessAccount.accountName,
      status: location.status,
      lastSyncedAt: location.lastSyncedAt ? toIsoDateTimeString(location.lastSyncedAt) : null,
      syncStatus: location.syncStatus ?? null,
      syncError: location.syncError ?? null,
      primaryCategory,
      connectionStatus: location.businessAccount.googleConnection?.status ?? null,
      optimizationScore: typeof latestAudit?.overallScore === "number" ? latestAudit.overallScore : null,
      completionPct,
      pendingCount,
    },
    latestAudit: latestAudit
      ? {
          auditDate: toIsoDateString(latestAudit.auditDate),
          overallScore: latestAudit.overallScore,
          completenessScore: latestAudit.completenessScore,
          categoryScore: latestAudit.categoryScore,
          serviceScore: latestAudit.serviceScore,
          contentScore: latestAudit.contentScore,
          mediaScore: latestAudit.mediaScore,
          reviewScore: latestAudit.reviewScore,
          engagementScore: latestAudit.engagementScore,
          attributeScore: latestAudit.attributeScore,
          notes: latestAudit.notesJson,
        }
      : null,
    healthCards,
    coreBusinessInfo,
    servicesSummary: {
      activeCount: servicesCount,
      topServices: topServices.map((s) => ({
        id: s.id,
        serviceName: s.serviceName,
        categoryGroup: s.categoryGroup,
        status: s.status,
      })),
    },
    reviewsSummary: {
      totalCount: totalReviewsCount,
      pendingCount: unrespondedReviewsCount ?? 0,
      respondedCount: respondedReviewsCount,
      avgRating:
        typeof reviewsAgg._avg.rating === "number" ? reviewsAgg._avg.rating : null,
      pendingSample: pendingReviewsSample.map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        rating: r.rating,
        reviewDate: r.reviewDate ? toIsoDateTimeString(r.reviewDate) : null,
        reviewText: r.reviewText,
      })),
    },
    postsSummary: {
      draftOrReviewCount: draftOrReviewPostsCount,
      publishedCount: await prisma.post.count({
        where: { locationId: location.id, publishStatus: "published" },
      }),
      topDrafts: topDraftPosts.map((p) => ({
        id: p.id,
        title: p.title,
        publishStatus: p.publishStatus,
        createdAt: toIsoDateTimeString(p.createdAt),
      })),
    },
    recommendationsSummary: {
      pendingCount: pendingRecommendationsCount,
      items: topRecommendations.map((r) => ({
        id: r.id,
        title: r.title,
        recommendationType: r.recommendationType,
        priority: r.priority,
        status: r.status,
      })),
    },
    changelogPreview: {
      items: recentChanges.map((c) => ({
        id: c.id,
        createdAt: toIsoDateTimeString(c.createdAt),
        entityType: c.entityType as ChangelogEntityType,
        actionType: c.actionType as ChangelogActionType,
        recommendationTitle: c.recommendation?.title ?? null,
      })),
    },
    performanceSnapshot: latestPerformance
      ? {
          snapshotDate: toIsoDateString(latestPerformance.snapshotDate),
          calls: latestPerformance.calls,
          websiteClicks: latestPerformance.websiteClicks,
          directionRequests: latestPerformance.directionRequests,
          profileViews: latestPerformance.profileViews,
          photoViews: latestPerformance.photoViews,
        }
      : null,
    recommendationOutcomes: {
      publishedCount: publishedRecCount ?? 0,
      failedCount: failedRecCount ?? 0,
    },
  };

  return payload;
}

