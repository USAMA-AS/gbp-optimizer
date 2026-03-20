import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { rejectService } from "@/services/services/service-approval.service";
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

export async function POST(
  req: Request,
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
    const body = await req.json().catch(() => ({}));
    const rejectionNotes = body.rejectionNotes as string | undefined;

    const updated = await rejectService(id, session.user.id, session.user.role, rejectionNotes);

    if (!updated) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Service not found" } },
        { status: 404 }
      );
    }

    const service = await getServiceById(id, session.user.id);
    return NextResponse.json({
      data: service ? serializeService(service) : updated,
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
