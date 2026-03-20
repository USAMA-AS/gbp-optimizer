import { prisma } from "@/lib/db";
import type { ChangelogEntityType, ChangelogActionType, PublishResult } from "@prisma/client";

export interface ListChangesFilters {
  locationId?: string;
  entityType?: ChangelogEntityType;
  actionType?: ChangelogActionType;
  publishResult?: PublishResult;
  userId?: string;
  approvedByUserId?: string;
  publishedByUserId?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

export async function listChangesForUser(
  userId: string,
  filters: ListChangesFilters
) {
  const where: Record<string, unknown> = {};

  if (filters.locationId) {
    // Must validate user has access to this location (prevent IDOR)
    const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
    await requireLocationForUser(filters.locationId, userId);
    where.locationId = filters.locationId;
  } else {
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
    const locationIds = (
      await prisma.location.findMany({
        where: { businessAccountId: { in: accountIds } },
        select: { id: true },
      })
    ).map((l) => l.id);
    if (locationIds.length > 0) {
      where.locationId = { in: locationIds };
    } else {
      return [];
    }
  }

  if (filters.entityType) where.entityType = filters.entityType;
  if (filters.actionType) where.actionType = filters.actionType;
  if (filters.publishResult) where.publishResult = filters.publishResult;
  if (filters.approvedByUserId) where.approvedByUserId = filters.approvedByUserId;
  if (filters.publishedByUserId) where.publishedByUserId = filters.publishedByUserId;
  if (filters.userId) {
    where.OR = [
      { approvedByUserId: filters.userId },
      { publishedByUserId: filters.userId },
    ];
  }

  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) {
      (where.createdAt as Record<string, Date>).gte = new Date(filters.dateFrom);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      (where.createdAt as Record<string, Date>).lte = to;
    }
  }

  return prisma.changeLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: Math.min(filters.limit ?? 50, 100),
    skip: filters.offset ?? 0,
    include: {
      location: {
        select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } },
      },
      recommendation: { select: { id: true, title: true, recommendationType: true } },
      approvedByUser: { select: { id: true, name: true, email: true } },
      publishedByUser: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getChangeById(changeId: string, userId: string) {
  const change = await prisma.changeLog.findUnique({
    where: { id: changeId },
    include: {
      location: {
        select: {
          id: true,
          locationName: true,
          lastSyncedAt: true,
          syncStatus: true,
          syncError: true,
          businessAccount: { select: { accountName: true, id: true } },
        },
      },
      recommendation: {
        select: {
          id: true,
          title: true,
          recommendationType: true,
          status: true,
          summary: true,
        },
      },
      approvedByUser: { select: { id: true, name: true, email: true } },
      publishedByUser: { select: { id: true, name: true, email: true } },
    },
  });
  if (!change) return null;

  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(change.locationId, userId);
  return change;
}
