import type {
  RecommendationStatus,
  RecommendationType,
  RecommendationPriority,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { recommendationRepository } from "./recommendation.repository";
import { requireLocationForUser } from "./analysis-data-loader";

export interface ListRecommendationsFilters {
  locationId?: string;
  status?: RecommendationStatus;
  statusIn?: RecommendationStatus[];
  type?: RecommendationType;
  priority?: RecommendationPriority;
}

export async function listRecommendationsForUser(
  userId: string,
  filters: ListRecommendationsFilters
) {
  if (filters.locationId) {
    await requireLocationForUser(filters.locationId, userId);
    return recommendationRepository.findMany({
      locationId: filters.locationId,
      status: filters.status,
      statusIn: filters.statusIn,
      type: filters.type,
      priority: filters.priority,
    });
  }

  const connections = await prisma.googleConnection.findMany({
    where: { userId, status: "active" },
    select: { id: true },
  });
  const connectionIds = connections.map((c) => c.id);
  const accounts = await prisma.businessAccount.findMany({
    where: { googleConnectionId: { in: connectionIds } },
    select: { id: true },
  });
  const accountIds = accounts.map((a) => a.id);
  const locations = await prisma.location.findMany({
    where: { businessAccountId: { in: accountIds } },
    select: { id: true },
  });
  const locationIds = locations.map((l) => l.id);

  if (locationIds.length === 0) return [];

  return prisma.recommendation.findMany({
    where: {
      locationId: { in: locationIds },
      ...(filters.status && { status: filters.status }),
      ...(filters.statusIn?.length && { status: { in: filters.statusIn } }),
      ...(filters.type && { recommendationType: filters.type }),
      ...(filters.priority && { priority: filters.priority }),
    },
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    include: {
      location: {
        select: {
          id: true,
          locationName: true,
          businessAccount: { select: { accountName: true } },
        },
      },
    },
  });
}

export async function getRecommendation(id: string, userId: string) {
  const rec = await prisma.recommendation.findUnique({
    where: { id },
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      approvals: { orderBy: { reviewedAt: "desc" }, include: { reviewedByUser: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!rec) return null;
  await requireLocationForUser(rec.locationId, userId);
  return rec;
}
