import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { canSubmitForReview, canApproveOrReject } from "@/lib/approval-permissions";

export async function submitPost(postId: string, userId: string, userRole: UserRole) {
  if (!canSubmitForReview(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { locationId: true, publishStatus: true },
  });
  if (!post) return null;
  await requireLocationForUser(post.locationId, userId);

  if (post.publishStatus !== "draft") {
    throw new Error("Only draft posts can be submitted");
  }

  return prisma.post.update({
    where: { id: postId },
    data: { publishStatus: "needs_review" },
  });
}

export async function approvePost(postId: string, userId: string, userRole: UserRole) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { locationId: true, publishStatus: true },
  });
  if (!post) return null;
  await requireLocationForUser(post.locationId, userId);

  if (post.publishStatus !== "needs_review") {
    throw new Error("Only posts in needs_review can be approved");
  }

  return prisma.post.update({
    where: { id: postId },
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

export async function rejectPost(
  postId: string,
  userId: string,
  userRole: UserRole,
  rejectionNotes?: string | null
) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { locationId: true, publishStatus: true },
  });
  if (!post) return null;
  await requireLocationForUser(post.locationId, userId);

  if (post.publishStatus !== "needs_review") {
    throw new Error("Only posts in needs_review can be rejected");
  }

  return prisma.post.update({
    where: { id: postId },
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
