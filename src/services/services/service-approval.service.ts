import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { canSubmitForReview, canApproveOrReject } from "@/lib/approval-permissions";

export async function submitService(serviceId: string, userId: string, userRole: UserRole) {
  if (!canSubmitForReview(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { locationId: true, publishStatus: true },
  });
  if (!service) return null;
  await requireLocationForUser(service.locationId, userId);

  if (service.publishStatus !== "draft") {
    throw new Error("Only draft services can be submitted");
  }

  return prisma.service.update({
    where: { id: serviceId },
    data: { publishStatus: "needs_review" },
  });
}

export async function approveService(serviceId: string, userId: string, userRole: UserRole) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { locationId: true, publishStatus: true },
  });
  if (!service) return null;
  await requireLocationForUser(service.locationId, userId);

  if (service.publishStatus !== "needs_review") {
    throw new Error("Only services in needs_review can be approved");
  }

  return prisma.service.update({
    where: { id: serviceId },
    data: {
      publishStatus: "approved",
      approvedByUserId: userId,
      approvedAt: new Date(),
      rejectedByUserId: null,
      rejectedAt: null,
      rejectionNotes: null,
    },
  });
}

export async function rejectService(
  serviceId: string,
  userId: string,
  userRole: UserRole,
  rejectionNotes?: string | null
) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { locationId: true, publishStatus: true },
  });
  if (!service) return null;
  await requireLocationForUser(service.locationId, userId);

  if (service.publishStatus !== "needs_review") {
    throw new Error("Only services in needs_review can be rejected");
  }

  return prisma.service.update({
    where: { id: serviceId },
    data: {
      publishStatus: "draft",
      rejectedByUserId: userId,
      rejectedAt: new Date(),
      rejectionNotes: rejectionNotes ?? null,
      approvedByUserId: null,
      approvedAt: null,
    },
  });
}
