import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { generateRecommendationsForLocation } from "@/services/recommendations/generation.service";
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
    const locationId = body.locationId as string | undefined;

    if (!locationId || typeof locationId !== "string") {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    const result = await generateRecommendationsForLocation(
      locationId,
      session.user.id
    );

    return NextResponse.json({
      data: { created: result.created, deleted: result.deleted },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
