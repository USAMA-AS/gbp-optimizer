import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { canPublishRecommendation } from "@/lib/approval-permissions";
import { prisma } from "@/lib/db";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { getServiceById } from "@/services/services/service-manager";
import { handleApiError } from "@/lib/errors";

function serializeService(
  service: NonNullable<Awaited<ReturnType<typeof getServiceById>>>
) {
  return {
    ...service,
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
    approvedAt: service.approvedAt?.toISOString() ?? null,
    rejectedAt: service.rejectedAt?.toISOString() ?? null,
  };
}

/**
 * Publish service to Google Business Profile.
 * For now updates local status to "published". GBP API integration via publishing adapter when implemented.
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

    const service = await prisma.service.findUnique({
      where: { id },
      select: { locationId: true, publishStatus: true },
    });

    if (!service) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Service not found" } },
        { status: 404 }
      );
    }

    await requireLocationForUser(service.locationId, session.user.id);

    if (service.publishStatus !== "approved") {
      return NextResponse.json(
        {
          error: {
            code: "BAD_REQUEST",
            message: "Service must be approved before publishing",
          },
        },
        { status: 400 }
      );
    }

    const updated = await prisma.service.update({
      where: { id },
      data: { publishStatus: "published" },
    });

    const full = await getServiceById(id, session.user.id);
    return NextResponse.json({
      data: full ? serializeService(full) : updated,
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
