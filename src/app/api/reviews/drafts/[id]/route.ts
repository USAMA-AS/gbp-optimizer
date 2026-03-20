import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { updateReviewDraft } from "@/services/reviews/review-draft.service";
import { handleApiError } from "@/lib/errors";
import type { DraftTone } from "@prisma/client";

const VALID_TONES: DraftTone[] = ["professional", "friendly", "empathetic"];

export async function PATCH(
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
    const draftText = body.draftText as string | undefined;
    const tone = body.tone as DraftTone | undefined;

    if (typeof draftText !== "string" || draftText.trim().length === 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "draftText is required" } },
        { status: 400 }
      );
    }

    if (tone != null && !VALID_TONES.includes(tone)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid tone" } },
        { status: 400 }
      );
    }

    const draft = await updateReviewDraft(id, session.user.id, {
      draftText: draftText.trim(),
      tone,
    });

    if (!draft) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Draft not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: {
        ...draft,
        createdAt: draft.createdAt.toISOString(),
        updatedAt: draft.updatedAt.toISOString(),
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
