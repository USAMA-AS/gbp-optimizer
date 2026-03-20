import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getReviewById } from "@/services/reviews/review.service";
import { handleApiError } from "@/lib/errors";

function serializeReview(review: NonNullable<Awaited<ReturnType<typeof getReviewById>>>) {
  return {
    ...review,
    reviewDate: review.reviewDate?.toISOString() ?? null,
    respondedAt: review.respondedAt?.toISOString() ?? null,
    drafts: review.drafts.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
      approvedAt: d.approvedAt?.toISOString() ?? null,
      rejectedAt: d.rejectedAt?.toISOString() ?? null,
    })),
  };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const { id } = await params;
    const review = await getReviewById(id, session.user.id);

    if (!review) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Review not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: serializeReview(review) });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
