/**
 * Approval workflow service.
 * Handles submit, approve, reject, request changes, and edit with permission checks.
 */

import type { UserRole } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import {
  canEditRecommendation,
  canSubmitForReview,
  canApproveOrReject,
  canRequestChanges,
  isEditableStatus,
  isSubmittableStatus,
  isReviewableStatus,
} from "@/lib/approval-permissions";
import { requireLocationForUser } from "./analysis-data-loader";
import { createApprovalAuditEntry } from "./approval-audit.service";
import { logger } from "@/lib/logger";
import { logSecurityEvent } from "@/lib/security-logger";

export interface EditRecommendationInput {
  title?: string;
  summary?: string | null;
  rationale?: string | null;
  proposedValueJson?: Prisma.InputJsonValue;
}

export async function editRecommendation(
  recommendationId: string,
  userId: string,
  userRole: UserRole,
  input: EditRecommendationInput
) {
  if (!canEditRecommendation(userRole)) {
    throw Errors.Forbidden("You do not have permission to edit recommendations.");
  }

  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
    include: { location: { include: { businessAccount: { include: { googleConnection: true } } } } },
  });
  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  if (!isEditableStatus(rec.status)) {
    throw Errors.BadRequest(
      `Cannot edit recommendation in status "${rec.status}". Only new or drafted recommendations can be edited.`
    );
  }

  const priorStatus = rec.status;
  const updateData: Parameters<typeof prisma.recommendation.update>[0]["data"] = {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.summary !== undefined && { summary: input.summary }),
    ...(input.rationale !== undefined && { rationale: input.rationale }),
    ...(input.proposedValueJson !== undefined && { proposedValueJson: input.proposedValueJson }),
    status: "drafted",
    editedAt: new Date(),
    editedByUserId: userId,
  };

  if (input.proposedValueJson !== undefined && rec.originalProposedValueJson == null && rec.proposedValueJson != null) {
    updateData.originalProposedValueJson = rec.proposedValueJson as Prisma.InputJsonValue;
  }

  const updated = await prisma.recommendation.update({
    where: { id: recommendationId },
    data: updateData,
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
    },
  });

  logger.info("Recommendation edited", { recommendationId, userId });
  return updated;
}

export async function submitForReview(recommendationId: string, userId: string, userRole: UserRole) {
  if (!canSubmitForReview(userRole)) {
    throw Errors.Forbidden("You do not have permission to submit recommendations for review.");
  }

  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
    include: { location: { select: { id: true } } },
  });
  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  if (!isSubmittableStatus(rec.status)) {
    throw Errors.BadRequest(
      `Cannot submit recommendation in status "${rec.status}". Only new or drafted recommendations can be submitted.`
    );
  }

  const priorStatus = rec.status;
  const updated = await prisma.recommendation.update({
    where: { id: recommendationId },
    data: {
      status: "needs_review",
      submittedAt: new Date(),
      submittedByUserId: userId,
    },
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
    },
  });

  await createApprovalAuditEntry({
    locationId: rec.locationId,
    recommendationId,
    actionType: "submitted",
    priorStatus,
    newStatus: "needs_review",
    actingUserId: userId,
  });

  logger.info("Recommendation submitted for review", { recommendationId, userId });
  return updated;
}

export async function approveRecommendation(
  recommendationId: string,
  userId: string,
  userRole: UserRole,
  reviewNotes?: string | null
) {
  if (!canApproveOrReject(userRole)) {
    throw Errors.Forbidden("You do not have permission to approve recommendations.");
  }

  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
  });
  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  if (!isReviewableStatus(rec.status)) {
    throw Errors.BadRequest(
      `Cannot approve recommendation in status "${rec.status}". Only recommendations in needs_review can be approved.`
    );
  }

  const priorStatus = rec.status;
  await prisma.$transaction([
    prisma.recommendation.update({
      where: { id: recommendationId },
      data: { status: "approved" },
    }),
    prisma.approval.create({
      data: {
        recommendationId,
        reviewedByUserId: userId,
        decision: "approved",
        priorStatus,
        newStatus: "approved",
        reviewNotes: reviewNotes ?? null,
        reviewedAt: new Date(),
      },
    }),
  ]);

  await createApprovalAuditEntry({
    locationId: rec.locationId,
    recommendationId,
    actionType: "approved",
    priorStatus,
    newStatus: "approved",
    actingUserId: userId,
    reviewNotes,
  });

  const updated = await prisma.recommendation.findUniqueOrThrow({
    where: { id: recommendationId },
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      approvals: { orderBy: { reviewedAt: "desc" }, take: 1 },
    },
  });

  logger.info("Recommendation approved", { recommendationId, userId });
  logSecurityEvent({
    type: "APPROVAL_ACTION",
    userId,
    resource: recommendationId,
    action: "approved",
    locationId: rec.locationId,
  });
  return updated;
}

export async function rejectRecommendation(
  recommendationId: string,
  userId: string,
  userRole: UserRole,
  reviewNotes?: string | null
) {
  if (!canApproveOrReject(userRole)) {
    throw Errors.Forbidden("You do not have permission to reject recommendations.");
  }

  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
  });
  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  if (!isReviewableStatus(rec.status)) {
    throw Errors.BadRequest(
      `Cannot reject recommendation in status "${rec.status}". Only recommendations in needs_review can be rejected.`
    );
  }

  const priorStatus = rec.status;
  await prisma.$transaction([
    prisma.recommendation.update({
      where: { id: recommendationId },
      data: { status: "rejected" },
    }),
    prisma.approval.create({
      data: {
        recommendationId,
        reviewedByUserId: userId,
        decision: "rejected",
        priorStatus,
        newStatus: "rejected",
        reviewNotes: reviewNotes ?? null,
        reviewedAt: new Date(),
      },
    }),
  ]);

  await createApprovalAuditEntry({
    locationId: rec.locationId,
    recommendationId,
    actionType: "rejected",
    priorStatus,
    newStatus: "rejected",
    actingUserId: userId,
    reviewNotes,
  });

  const updated = await prisma.recommendation.findUniqueOrThrow({
    where: { id: recommendationId },
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      approvals: { orderBy: { reviewedAt: "desc" }, take: 1 },
    },
  });

  logger.info("Recommendation rejected", { recommendationId, userId });
  logSecurityEvent({
    type: "APPROVAL_ACTION",
    userId,
    resource: recommendationId,
    action: "rejected",
    locationId: rec.locationId,
  });
  return updated;
}

export async function requestChanges(
  recommendationId: string,
  userId: string,
  userRole: UserRole,
  reviewNotes?: string | null
) {
  if (!canRequestChanges(userRole)) {
    throw Errors.Forbidden("You do not have permission to request changes on recommendations.");
  }

  const rec = await prisma.recommendation.findFirst({
    where: { id: recommendationId },
  });
  if (!rec) throw Errors.NotFound("Recommendation");
  await requireLocationForUser(rec.locationId, userId);

  if (!isReviewableStatus(rec.status)) {
    throw Errors.BadRequest(
      `Cannot request changes on recommendation in status "${rec.status}". Only recommendations in needs_review can be sent back for revision.`
    );
  }

  const priorStatus = rec.status;
  await prisma.$transaction([
    prisma.recommendation.update({
      where: { id: recommendationId },
      data: { status: "drafted" },
    }),
    prisma.approval.create({
      data: {
        recommendationId,
        reviewedByUserId: userId,
        decision: "request_changes",
        priorStatus,
        newStatus: "drafted",
        reviewNotes: reviewNotes ?? null,
        reviewedAt: new Date(),
      },
    }),
  ]);

  await createApprovalAuditEntry({
    locationId: rec.locationId,
    recommendationId,
    actionType: "request_changes",
    priorStatus,
    newStatus: "drafted",
    actingUserId: userId,
    reviewNotes,
  });

  const updated = await prisma.recommendation.findUniqueOrThrow({
    where: { id: recommendationId },
    include: {
      location: { select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } } },
      approvals: { orderBy: { reviewedAt: "desc" }, take: 1 },
    },
  });

  logger.info("Recommendation sent back for revision", { recommendationId, userId });
  logSecurityEvent({
    type: "APPROVAL_ACTION",
    userId,
    resource: recommendationId,
    action: "request_changes",
    locationId: rec.locationId,
  });
  return updated;
}
