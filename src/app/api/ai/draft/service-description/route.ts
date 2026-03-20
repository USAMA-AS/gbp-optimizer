import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { draftServiceDescription } from "@/services/ai/ai-drafting.service";
import { getServiceById } from "@/services/services/service-manager";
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
    const serviceId = body.serviceId as string | undefined;

    if (!serviceId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "serviceId is required" } },
        { status: 400 }
      );
    }

    const service = await getServiceById(serviceId, session.user.id);
    if (!service) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Service not found" } },
        { status: 404 }
      );
    }

    const result = await draftServiceDescription(
      service.locationId,
      service.id,
      service.serviceName,
      service.categoryGroup,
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
