/**
 * Creates changelog entries for approval workflow events.
 * Provides audit trail for submit, approve, reject, request_changes.
 */

import type { ChangelogActionType } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export type ApprovalAuditAction = "submitted" | "approved" | "rejected" | "request_changes";

export async function createApprovalAuditEntry(params: {
  locationId: string;
  recommendationId: string;
  actionType: ApprovalAuditAction;
  priorStatus: string;
  newStatus: string;
  actingUserId: string;
  reviewNotes?: string | null;
}): Promise<void> {
  const actionTypeMap: Record<ApprovalAuditAction, ChangelogActionType> = {
    submitted: "submitted",
    approved: "approved",
    rejected: "rejected",
    request_changes: "request_changes",
  };

  await prisma.changeLog.create({
    data: {
      locationId: params.locationId,
      entityType: "recommendation",
      entityId: params.recommendationId,
      actionType: actionTypeMap[params.actionType],
      previousValueJson: { status: params.priorStatus } as Prisma.InputJsonValue,
      newValueJson: {
        status: params.newStatus,
        ...(params.reviewNotes && { reviewNotes: params.reviewNotes }),
      } as Prisma.InputJsonValue,
      triggeredBy: "recommendation",
      recommendationId: params.recommendationId,
      approvedByUserId: params.actingUserId,
    },
  });
}
