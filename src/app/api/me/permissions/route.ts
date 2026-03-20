import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import {
  canEditRecommendation,
  canSubmitForReview,
  canApproveOrReject,
  canRequestChanges,
  canPublishRecommendation,
} from "@/lib/approval-permissions";

export async function GET() {
  const session = await getServerSession(getAuthOptions());
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const role = session.user.role;
  return NextResponse.json({
    data: {
      userId: session.user.id,
      role,
      canEditRecommendation: canEditRecommendation(role),
      canSubmitForReview: canSubmitForReview(role),
      canApproveOrReject: canApproveOrReject(role),
      canRequestChanges: canRequestChanges(role),
      canPublishRecommendation: canPublishRecommendation(role),
    },
  });
}
