import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { publishRecommendation } from "@/services/publishing/publishing.service";
import { canPublishRecommendation } from "@/lib/approval-permissions";
import { handleApiError } from "@/lib/errors";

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
    const result = await publishRecommendation(id, session.user.id);

    return NextResponse.json({ data: result });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
