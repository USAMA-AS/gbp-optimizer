import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";

/**
 * List AI generation logs for a location. Used for audit/transparency.
 */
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
    const locationId = searchParams.get("locationId");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10) || 20, 100);

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    await requireLocationForUser(locationId, session.user.id);

    const logs = await prisma.aiGenerationLog.findMany({
      where: { locationId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        draftType: true,
        entityType: true,
        entityId: true,
        modelUsed: true,
        outputPreview: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      data: logs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
