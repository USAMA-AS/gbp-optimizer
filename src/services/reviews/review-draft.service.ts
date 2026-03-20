import type { DraftStatus, DraftTone, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { canApproveOrReject, canPublishRecommendation } from "@/lib/approval-permissions";
import { draftReviewResponse } from "@/services/ai/ai-drafting.service";

/** Create a draft response for a review. Uses AI when available, otherwise stub. */
export async function createReviewDraft(
  reviewId: string,
  userId: string,
  options?: { tone?: DraftTone }
) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, locationId: true, reviewText: true, rating: true },
  });
  if (!review) return null;
  await requireLocationForUser(review.locationId, userId);

  const tone = options?.tone ?? "professional";
  let draftText: string;
  let aiModel: string | null = null;

  const aiResult = await draftReviewResponse(
    review.locationId,
    review.id,
    review.reviewText,
    review.rating,
    userId,
    { tone }
  );

  if (aiResult) {
    draftText = aiResult.text;
    aiModel = aiResult.modelUsed;
  } else {
    draftText = generateStubResponse(review.reviewText, tone);
  }

  return prisma.reviewResponseDraft.create({
    data: {
      reviewId: review.id,
      draftText,
      tone,
      status: "draft",
      aiModel,
    },
    include: {
      review: {
        select: {
          id: true,
          reviewerName: true,
          reviewText: true,
          responseStatus: true,
        },
      },
    },
  });
}

function generateStubResponse(reviewText: string | null, tone: DraftTone): string {
  const base =
    "Thank you for taking the time to leave a review. We appreciate your feedback and are glad to hear about your experience. If there's anything we can do to improve, please don't hesitate to reach out.";
  if (!reviewText?.trim()) return base;
  if (tone === "empathetic")
    return "Thank you so much for sharing your experience. We truly value your feedback and want you to know we're here to help. Please reach out if you'd like to discuss further.";
  if (tone === "friendly")
    return "Thanks so much for your review! We're thrilled you took the time to share your experience. We hope to see you again soon!";
  return base;
}

export async function updateReviewDraft(
  draftId: string,
  userId: string,
  data: { draftText: string; tone?: DraftTone }
) {
  const draft = await prisma.reviewResponseDraft.findUnique({
    where: { id: draftId },
    include: { review: { select: { locationId: true } } },
  });
  if (!draft) return null;
  await requireLocationForUser(draft.review.locationId, userId);

  return prisma.reviewResponseDraft.update({
    where: { id: draftId },
    data: {
      draftText: data.draftText,
      ...(data.tone != null && { tone: data.tone }),
    },
    include: {
      review: {
        select: {
          id: true,
          reviewerName: true,
          reviewText: true,
          responseStatus: true,
        },
      },
    },
  });
}

export async function submitReviewDraft(draftId: string, userId: string) {
  return updateDraftStatus(draftId, userId, "needs_review");
}

export async function approveReviewDraft(draftId: string, userId: string, userRole: UserRole) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  return updateDraftStatus(draftId, userId, "approved", "approve");
}

export async function rejectReviewDraft(
  draftId: string,
  userId: string,
  userRole: UserRole,
  rejectionNotes?: string | null
) {
  if (!canApproveOrReject(userRole)) throw Errors.Forbidden("Insufficient permissions");
  return updateDraftStatus(draftId, userId, "draft", "reject", rejectionNotes);
}

export async function publishReviewDraft(draftId: string, userId: string, userRole: UserRole) {
  if (!canPublishRecommendation(userRole)) throw Errors.Forbidden("Insufficient permissions");
  const draft = await prisma.reviewResponseDraft.findUnique({
    where: { id: draftId },
    include: { review: { select: { locationId: true, id: true } } },
  });
  if (!draft) return null;
  await requireLocationForUser(draft.review.locationId, userId);

  if (draft.status !== "approved") {
    throw new Error("Draft must be approved before publishing");
  }

  await prisma.$transaction([
    prisma.reviewResponseDraft.update({
      where: { id: draftId },
      data: { status: "published" },
    }),
    prisma.review.update({
      where: { id: draft.reviewId },
      data: {
        responseText: draft.draftText,
        responseStatus: "responded",
        respondedAt: new Date(),
      },
    }),
  ]);

  return prisma.reviewResponseDraft.findUnique({
    where: { id: draftId },
    include: {
      review: {
        select: {
          id: true,
          responseText: true,
          responseStatus: true,
          respondedAt: true,
        },
      },
    },
  });
}

async function updateDraftStatus(
  draftId: string,
  userId: string,
  newStatus: DraftStatus,
  action?: "approve" | "reject",
  rejectionNotes?: string | null
) {
  const draft = await prisma.reviewResponseDraft.findUnique({
    where: { id: draftId },
    include: { review: { select: { locationId: true } } },
  });
  if (!draft) return null;
  await requireLocationForUser(draft.review.locationId, userId);

  const updateData: Record<string, unknown> = { status: newStatus };
  if (action === "approve") {
    updateData.approvedByUserId = userId;
    updateData.approvedAt = new Date();
    updateData.rejectedByUserId = null;
    updateData.rejectedAt = null;
    updateData.rejectionNotes = null;
  } else if (action === "reject") {
    updateData.rejectedByUserId = userId;
    updateData.rejectedAt = new Date();
    updateData.rejectionNotes = rejectionNotes ?? null;
    updateData.approvedByUserId = null;
    updateData.approvedAt = null;
  }

  return prisma.reviewResponseDraft.update({
    where: { id: draftId },
    data: updateData as object,
    include: {
      review: {
        select: {
          id: true,
          reviewerName: true,
          reviewText: true,
          responseStatus: true,
        },
      },
    },
  });
}
