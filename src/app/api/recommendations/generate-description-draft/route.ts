import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { draftBusinessDescription } from "@/services/ai/ai-drafting.service";
import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";

/**
 * Generate an AI business description draft and create a recommendation for it.
 * User can edit, approve, and publish via the normal recommendation flow.
 */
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
    const locationId = body.locationId as string | undefined;

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    await requireLocationForUser(locationId, session.user.id);

    const result = await draftBusinessDescription(locationId, session.user.id);

    if (!result) {
      return NextResponse.json(
        { error: { code: "SERVICE_UNAVAILABLE", message: "AI draft generation failed" } },
        { status: 503 }
      );
    }

    const rec = await prisma.recommendation.create({
      data: {
        locationId,
        recommendationType: "description",
        title: "Improve business description",
        summary: "AI-generated draft for your Google Business Profile description.",
        rationale: "A clear, engaging description helps customers find and choose your business.",
        priority: "medium",
        estimatedImpact: "high",
        targetEntityType: "business_description",
        targetEntityId: null,
        currentValueJson: {},
        proposedValueJson: { description: result.text },
        status: "new",
      },
      include: {
        location: {
          select: { id: true, locationName: true, businessAccount: { select: { accountName: true } } },
        },
      },
    });

    return NextResponse.json({
      data: {
        recommendation: {
          id: rec.id,
          title: rec.title,
          proposedValueJson: rec.proposedValueJson,
          location: rec.location,
        },
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
