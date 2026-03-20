import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { publishRecommendation } from "@/services/publishing/publishing.service";
import { canPublishRecommendation } from "@/lib/approval-permissions";
import { handleApiError } from "@/lib/errors";
import type { PublishResultOutput } from "@/services/publishing/publishing.service";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    if (!canPublishRecommendation(session.user.role)) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You do not have permission to publish" } },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const recommendationIds = body.recommendationIds as string[] | undefined;

    if (!Array.isArray(recommendationIds) || recommendationIds.length === 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "recommendationIds must be a non-empty array" } },
        { status: 400 }
      );
    }

    const maxBatch = 10;
    const ids = recommendationIds.slice(0, maxBatch);

    const results: PublishResultOutput[] = [];
    for (const id of ids) {
      try {
        const result = await publishRecommendation(id, session.user.id);
        results.push(result);
      } catch (e) {
        results.push({
          recommendationId: id,
          status: "failed",
          publishResult: "failed",
          error: e instanceof Error ? e.message : "Publish failed",
        });
      }
    }

    return NextResponse.json({
      data: {
        results,
        attempted: ids.length,
        succeeded: results.filter((r) => r.status === "published").length,
        failed: results.filter((r) => r.status === "failed").length,
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
