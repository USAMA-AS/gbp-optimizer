import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { listServices, createService } from "@/services/services/service-manager";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";
import type { ServiceStatus, PublishStatus } from "@prisma/client";

const VALID_STATUSES: ServiceStatus[] = ["active", "removed"];
const VALID_PUBLISH_STATUSES: PublishStatus[] = [
  "draft",
  "needs_review",
  "approved",
  "published",
  "failed",
];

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
    const status = searchParams.get("status") as ServiceStatus | null;
    const publishStatus = searchParams.get("publishStatus") as PublishStatus | null;

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    if (status && !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid status" } },
        { status: 400 }
      );
    }

    if (publishStatus && !VALID_PUBLISH_STATUSES.includes(publishStatus)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid publishStatus" } },
        { status: 400 }
      );
    }

    await requireLocationForUser(locationId, session.user.id);
    const services = await listServices(locationId, {
      status: status ?? undefined,
      publishStatus: publishStatus ?? undefined,
    });

    return NextResponse.json({
      data: services.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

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
    const serviceName = body.serviceName as string | undefined;

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    if (!serviceName?.trim()) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "serviceName is required" } },
        { status: 400 }
      );
    }

    const service = await createService(locationId, session.user.id, {
      serviceName,
      description: body.description,
      categoryGroup: body.categoryGroup,
    });

    return NextResponse.json({
      data: {
        ...service,
        createdAt: service.createdAt.toISOString(),
        updatedAt: service.updatedAt.toISOString(),
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
