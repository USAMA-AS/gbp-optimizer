import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { listRecommendationsForUser } from "@/services/recommendations/recommendation.service";
import { handleApiError } from "@/lib/errors";
import type { RecommendationStatus, RecommendationType, RecommendationPriority } from "@prisma/client";

const VALID_STATUSES: RecommendationStatus[] = [
  "new",
  "drafted",
  "needs_review",
  "approved",
  "rejected",
  "published",
  "failed",
];
const VALID_TYPES: RecommendationType[] = [
  "category",
  "service",
  "description",
  "post",
  "review_response",
  "media",
  "attribute",
  "core_info",
];
const VALID_PRIORITIES: RecommendationPriority[] = ["critical", "high", "medium", "low"];

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId") ?? undefined;
    const status = searchParams.get("status") as RecommendationStatus | null;
    const statusIn = searchParams.get("statusIn")?.split(",").filter(Boolean) as RecommendationStatus[] | undefined;
    const type = searchParams.get("type") as RecommendationType | null;
    const priority = searchParams.get("priority") as RecommendationPriority | null;

    if (statusIn?.length && statusIn.some((s) => !VALID_STATUSES.includes(s))) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid statusIn value" } },
        { status: 400 }
      );
    }
    if (status && !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid status value" } },
        { status: 400 }
      );
    }
    if (type && !VALID_TYPES.includes(type)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid type value" } },
        { status: 400 }
      );
    }
    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid priority value" } },
        { status: 400 }
      );
    }

    const items = await listRecommendationsForUser(session.user.id, {
      locationId,
      status: status ?? undefined,
      statusIn: statusIn?.length ? statusIn : undefined,
      type: type ?? undefined,
      priority: priority ?? undefined,
    });

    return NextResponse.json({ data: items });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
