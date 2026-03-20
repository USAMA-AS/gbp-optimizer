import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { draftRecommendationRationale } from "@/services/ai/ai-drafting.service";
import { getRecommendation } from "@/services/recommendations/recommendation.service";
import { handleApiError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const recommendationId = body.recommendationId as string | undefined;

    if (!recommendationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "recommendationId is required" } },
        { status: 400 }
      );
    }

    const rec = await getRecommendation(recommendationId, session.user.id);
    if (!rec) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Recommendation not found" } },
        { status: 404 }
      );
    }

    const result = await draftRecommendationRationale(
      rec.locationId,
      rec.id,
      rec.title,
      rec.summary,
      rec.rationale,
      rec.recommendationType,
      session.user.id
    );

    if (!result) {
      return NextResponse.json(
        { error: { code: "SERVICE_UNAVAILABLE", message: "AI draft generation failed" } },
        { status: 503 }
      );
    }

    return NextResponse.json({
      data: { text: result.text, modelUsed: result.modelUsed },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
