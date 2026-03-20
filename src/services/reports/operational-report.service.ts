/**
 * Operational reporting: aggregated metrics for internal team use.
 * Uses data already captured by the system.
 */

import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";

export interface OperationalReportFilters {
  locationId?: string;
  dateFrom?: string;
  dateTo?: string;
}

async function getLocationIdsForUser(userId: string, locationId?: string): Promise<string[]> {
  if (locationId) {
    await requireLocationForUser(locationId, userId);
    return [locationId];
  }
  const connections = await prisma.googleConnection.findMany({
    where: { userId, status: "active" },
    select: { id: true },
  });
  const accountIds = (
    await prisma.businessAccount.findMany({
      where: { googleConnectionId: { in: connections.map((c) => c.id) } },
      select: { id: true },
    })
  ).map((a) => a.id);
  const locations = await prisma.location.findMany({
    where: { businessAccountId: { in: accountIds } },
    select: { id: true },
  });
  return locations.map((l) => l.id);
}

function dateRange(locationIds: string[], dateFrom?: string, dateTo?: string) {
  const range: { gte?: Date; lte?: Date } = {};
  if (dateFrom) range.gte = new Date(dateFrom);
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    range.lte = to;
  }
  return Object.keys(range).length > 0 ? range : undefined;
}

export interface OperationalReport {
  recommendations: {
    created: number;
    approved: number;
    published: number;
    failed: number;
    pendingApprovals: number;
  };
  reviews: {
    total: number;
    unresponded: number;
    responded: number;
  };
  posts: {
    draft: number;
    needsReview: number;
    approved: number;
    published: number;
    failed: number;
  };
  recentChanges: number;
  locationHealth: Array<{
    locationId: string;
    locationName: string;
    accountName: string;
    lastSyncedAt: Date | null;
    syncStatus: string | null;
    syncError: string | null;
  }>;
}

export async function getOperationalReport(
  userId: string,
  filters?: OperationalReportFilters
): Promise<OperationalReport | null> {
  const locationIds = await getLocationIdsForUser(userId, filters?.locationId);
  if (locationIds.length === 0) return null;

  const range = dateRange(locationIds, filters?.dateFrom, filters?.dateTo);
  const createdAtRange = range ? { createdAt: range } : {};

  const [
    recCreated,
    recApproved,
    recPublished,
    recFailed,
    recPending,
    reviewCounts,
    postCounts,
    changelogCount,
    locations,
  ] = await Promise.all([
    prisma.recommendation.count({
      where: { locationId: { in: locationIds }, ...createdAtRange },
    }),
    prisma.recommendation.count({
      where: { locationId: { in: locationIds }, status: "approved" },
    }),
    prisma.recommendation.count({
      where: { locationId: { in: locationIds }, status: "published" },
    }),
    prisma.recommendation.count({
      where: { locationId: { in: locationIds }, status: "failed" },
    }),
    prisma.recommendation.count({
      where: { locationId: { in: locationIds }, status: "needs_review" },
    }),
    prisma.review.groupBy({
      by: ["responseStatus"],
      where: { locationId: { in: locationIds } },
      _count: true,
    }).then((r) =>
      r.reduce(
        (acc, row) => {
          acc.total += row._count;
          if (row.responseStatus === "responded") acc.responded += row._count;
          else acc.unresponded += row._count;
          return acc;
        },
        { total: 0, responded: 0, unresponded: 0 }
      )
    ),
    prisma.post.groupBy({
      by: ["publishStatus"],
      where: { locationId: { in: locationIds } },
      _count: true,
    }).then((r) => {
      const acc: Record<string, number> = { draft: 0, needs_review: 0, approved: 0, published: 0, failed: 0 };
      for (const row of r) {
        const status = (row.publishStatus ?? "draft") as string;
        acc[status] = row._count;
      }
      return acc;
    }),
    prisma.changeLog.count({
      where: {
        locationId: { in: locationIds },
        ...(range ? { createdAt: range } : {}),
      },
    }),
    prisma.location.findMany({
      where: { id: { in: locationIds } },
      select: {
        id: true,
        locationName: true,
        lastSyncedAt: true,
        syncStatus: true,
        syncError: true,
        businessAccount: { select: { accountName: true } },
      },
    }),
  ]);

  return {
    recommendations: {
      created: recCreated,
      approved: recApproved,
      published: recPublished,
      failed: recFailed,
      pendingApprovals: recPending,
    },
    reviews: {
      total: reviewCounts.total,
      unresponded: reviewCounts.unresponded,
      responded: reviewCounts.responded,
    },
    posts: {
      draft: postCounts.draft ?? 0,
      needsReview: postCounts.needs_review ?? 0,
      approved: postCounts.approved ?? 0,
      published: postCounts.published ?? 0,
      failed: postCounts.failed ?? 0,
    },
    recentChanges: changelogCount,
    locationHealth: locations.map((loc) => ({
      locationId: loc.id,
      locationName: loc.locationName,
      accountName: loc.businessAccount.accountName,
      lastSyncedAt: loc.lastSyncedAt,
      syncStatus: loc.syncStatus,
      syncError: loc.syncError,
    })),
  };
}
