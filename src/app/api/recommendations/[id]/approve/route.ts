import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { approveRecommendation } from "@/services/recommendations/approval.service";
import { handleApiError } from "@/lib/errors";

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
    const reviewNotes = body.reviewNotes as string | null | undefined;

    const updated = await approveRecommendation(
      id,
      session.user.id,
      session.user.role,
      reviewNotes ?? null
    );
    return NextResponse.json({ data: updated });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
