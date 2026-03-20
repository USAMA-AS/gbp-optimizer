/**
 * Repository for recommendations table.
 * Handles persistence only.
 */

import type {
  RecommendationStatus,
  RecommendationType,
  RecommendationPriority,
  EstimatedImpact,
} from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const recommendationRepository = {
  findMany({
    locationId,
    status,
    statusIn,
    type,
    priority,
  }: {
    locationId?: string;
    status?: RecommendationStatus;
    statusIn?: RecommendationStatus[];
    type?: RecommendationType;
    priority?: RecommendationPriority;
  }) {
    return prisma.recommendation.findMany({
      where: {
        ...(locationId && { locationId }),
        ...(status && { status }),
        ...(statusIn?.length && { status: { in: statusIn } }),
        ...(type && { recommendationType: type }),
        ...(priority && { priority }),
      },
      orderBy: [
        { priority: "asc" },
        { createdAt: "desc" },
      ],
      include: {
        location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      },
    });
  },

  findById(id: string) {
    return prisma.recommendation.findUnique({
      where: { id },
      include: {
        location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      },
    });
  },

  create(data: {
    locationId: string;
    recommendationType: RecommendationType;
    title: string;
    summary: string;
    rationale: string;
    priority: RecommendationPriority;
    estimatedImpact: EstimatedImpact;
    targetEntityType?: string | null;
    targetEntityId?: string | null;
    currentValueJson?: Prisma.InputJsonValue;
    proposedValueJson?: Prisma.InputJsonValue;
    status?: RecommendationStatus;
  }) {
    return prisma.recommendation.create({
      data: {
        ...data,
        status: data.status ?? "new",
        createdBySystem: true,
      },
    });
  },

  deleteManyByLocationAndStatus(locationId: string, statusIn: RecommendationStatus[]) {
    return prisma.recommendation.deleteMany({
      where: { locationId, status: { in: statusIn } },
    });
  },

  countByLocation(locationId: string, statusIn?: RecommendationStatus[]) {
    return prisma.recommendation.count({
      where: {
        locationId,
        ...(statusIn?.length && { status: { in: statusIn } }),
      },
    });
  },

  update(id: string, data: {
    title?: string;
    summary?: string | null;
    rationale?: string | null;
    proposedValueJson?: Prisma.InputJsonValue;
    status?: RecommendationStatus;
    editedAt?: Date | null;
    editedByUserId?: string | null;
    submittedAt?: Date | null;
    submittedByUserId?: string | null;
  }) {
    return prisma.recommendation.update({
      where: { id },
      data,
      include: {
        location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      },
    });
  },
};
