import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getRecommendation } from "@/services/recommendations/recommendation.service";
import { editRecommendation } from "@/services/recommendations/approval.service";
import { handleApiError } from "@/lib/errors";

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
    const title = body.title as string | undefined;
    const summary = body.summary as string | null | undefined;
    const rationale = body.rationale as string | null | undefined;
    const proposedValueJson = body.proposedValueJson as unknown;

    const input: Parameters<typeof editRecommendation>[3] = {};
    if (title !== undefined) input.title = title;
    if (summary !== undefined) input.summary = summary;
    if (rationale !== undefined) input.rationale = rationale;
    if (proposedValueJson !== undefined && proposedValueJson !== null) {
      input.proposedValueJson = proposedValueJson as Prisma.InputJsonValue;
    }

    const updated = await editRecommendation(id, session.user.id, session.user.role, input);

    return NextResponse.json({ data: updated });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

export async function GET(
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

    const { id } = await params;
    const recommendation = await getRecommendation(id, session.user.id);

    if (!recommendation) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Recommendation not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: recommendation });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
