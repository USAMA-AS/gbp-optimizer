import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { canPublishRecommendation } from "@/lib/approval-permissions";
import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";

/**
 * Publish post to Google Business Profile.
 * For now updates local status to "published". GBP API integration is via publishing adapter when implemented.
 */
export async function POST(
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
    if (!canPublishRecommendation(session.user.role)) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You do not have permission to publish" } },
        { status: 403 }
      );
    }

    const { id } = await params;

    const post = await prisma.post.findUnique({
      where: { id },
      select: { locationId: true, publishStatus: true },
    });

    if (!post) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Post not found" } },
        { status: 404 }
      );
    }

    await requireLocationForUser(post.locationId, session.user.id);

    if (post.publishStatus !== "approved") {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Post must be approved before publishing" } },
        { status: 400 }
      );
    }

    const updated = await prisma.post.update({
      where: { id },
      data: { publishStatus: "published", publishedAt: new Date() },
    });

    return NextResponse.json({
      data: {
        ...updated,
        publishedAt: updated.publishedAt?.toISOString() ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
