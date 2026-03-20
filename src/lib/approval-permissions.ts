/**
 * Role-based permissions for the approval workflow.
 * Enforced in both API routes and UI.
 */

import type { UserRole } from "@prisma/client";
import type { RecommendationStatus } from "@prisma/client";

const CAN_EDIT_ROLES: UserRole[] = ["admin", "strategist", "specialist"];
const CAN_SUBMIT_ROLES: UserRole[] = ["admin", "strategist", "specialist"];
const CAN_APPROVE_ROLES: UserRole[] = ["admin", "strategist"];
const CAN_PUBLISH_ROLES: UserRole[] = ["admin", "strategist"];
const EDITABLE_STATUSES: RecommendationStatus[] = ["new", "drafted"];
const SUBMITTABLE_STATUSES: RecommendationStatus[] = ["new", "drafted"];
const REVIEWABLE_STATUSES: RecommendationStatus[] = ["needs_review"];

export function canEditRecommendation(role: UserRole): boolean {
  return CAN_EDIT_ROLES.includes(role);
}

export function canSubmitForReview(role: UserRole): boolean {
  return CAN_SUBMIT_ROLES.includes(role);
}

export function canApproveOrReject(role: UserRole): boolean {
  return CAN_APPROVE_ROLES.includes(role);
}

export function canRequestChanges(role: UserRole): boolean {
  return CAN_APPROVE_ROLES.includes(role);
}

export function isEditableStatus(status: RecommendationStatus): boolean {
  return EDITABLE_STATUSES.includes(status);
}

export function isSubmittableStatus(status: RecommendationStatus): boolean {
  return SUBMITTABLE_STATUSES.includes(status);
}

export function isReviewableStatus(status: RecommendationStatus): boolean {
  return REVIEWABLE_STATUSES.includes(status);
}

export function canPublishRecommendation(role: UserRole): boolean {
  return CAN_PUBLISH_ROLES.includes(role);
}

export function canPublish(status: RecommendationStatus): boolean {
  return status === "approved";
}
