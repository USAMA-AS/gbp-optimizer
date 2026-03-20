import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { draftPost } from "@/services/ai/ai-drafting.service";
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

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    const result = await draftPost(locationId, session.user.id, {
      postType: body.postType,
      topic: body.topic,
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: "SERVICE_UNAVAILABLE", message: "AI draft generation failed" } },
        { status: 503 }
      );
    }

    return NextResponse.json({
      data: {
        title: result.title,
        body: result.body,
        modelUsed: result.modelUsed,
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
