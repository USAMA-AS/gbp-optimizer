import { prisma } from "@/lib/db";
import type { ServiceStatus, PublishStatus } from "@prisma/client";

export interface ListServicesFilters {
  status?: ServiceStatus;
  publishStatus?: PublishStatus | PublishStatus[];
}

export async function listServices(
  locationId: string,
  filters?: ListServicesFilters
) {
  const where: Record<string, unknown> = { locationId };
  if (filters?.status) where.status = filters.status;
  if (filters?.publishStatus != null) {
    if (Array.isArray(filters.publishStatus)) {
      where.publishStatus = { in: filters.publishStatus };
    } else {
      where.publishStatus = filters.publishStatus;
    }
  }
  return prisma.service.findMany({
    where,
    orderBy: [{ displayOrder: "asc" }, { serviceName: "asc" }],
    select: {
      id: true,
      externalServiceId: true,
      serviceName: true,
      description: true,
      categoryGroup: true,
      status: true,
      publishStatus: true,
      displayOrder: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getServiceById(serviceId: string, userId: string) {
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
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
  if (!service) return null;
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(service.locationId, userId);
  return service;
}

export async function createService(
  locationId: string,
  userId: string,
  data: { serviceName: string; description?: string | null; categoryGroup?: string | null }
) {
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(locationId, userId);

  const maxOrder = await prisma.service.aggregate({
    where: { locationId },
    _max: { displayOrder: true },
  });
  const displayOrder = (maxOrder._max.displayOrder ?? -1) + 1;

  return prisma.service.create({
    data: {
      locationId,
      serviceName: data.serviceName.trim(),
      description: data.description?.trim() || null,
      categoryGroup: data.categoryGroup?.trim() || null,
      status: "active",
      displayOrder,
      publishStatus: "draft",
    },
  });
}

export async function updateService(
  serviceId: string,
  userId: string,
  data: { serviceName?: string; description?: string | null; categoryGroup?: string | null }
) {
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { locationId: true, publishStatus: true },
  });
  if (!service) return null;
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(service.locationId, userId);

  if (service.publishStatus && !["draft", "needs_review"].includes(service.publishStatus)) {
    throw new Error("Cannot edit a service that is approved or published. Reject it first to make changes.");
  }

  return prisma.service.update({
    where: { id: serviceId },
    data: {
      ...(data.serviceName !== undefined && { serviceName: data.serviceName.trim() }),
      ...(data.description !== undefined && { description: data.description?.trim() || null }),
      ...(data.categoryGroup !== undefined && { categoryGroup: data.categoryGroup?.trim() || null }),
    },
  });
}

const MIN_RECOMMENDED_SERVICES = 3;

export interface ServiceSuggestion {
  message: string;
  currentCount: number;
  recommendedCount: number;
  suggestedNames?: string[];
}

export async function getServiceSuggestions(
  locationId: string,
  userId: string
): Promise<ServiceSuggestion | null> {
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(locationId, userId);

  const services = await prisma.service.findMany({
    where: { locationId, status: "active" },
    select: { serviceName: true },
  });
  const count = services.length;

  if (count >= MIN_RECOMMENDED_SERVICES) return null;

  const suggestedNames = [
    "Consultation",
    "Assessment",
    "Installation",
    "Repair",
    "Maintenance",
  ].filter(
    (name) =>
      !services.some(
        (s) => s.serviceName.toLowerCase() === name.toLowerCase()
      )
  );

  return {
    message: `Profile has ${count} service${count === 1 ? "" : "s"}. Add at least ${MIN_RECOMMENDED_SERVICES} to help customers understand what you offer.`,
    currentCount: count,
    recommendedCount: MIN_RECOMMENDED_SERVICES,
    suggestedNames: suggestedNames.slice(0, 5),
  };
}
