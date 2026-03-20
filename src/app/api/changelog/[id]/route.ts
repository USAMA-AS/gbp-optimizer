import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getChangeById } from "@/services/changelog/changelog.service";
import { handleApiError } from "@/lib/errors";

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
    const change = await getChangeById(id, session.user.id);

    if (!change) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Changelog entry not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: {
        ...change,
        previousValueJson: change.previousValueJson,
        newValueJson: change.newValueJson,
        createdAt: change.createdAt.toISOString(),
        publishedAt: change.publishedAt?.toISOString() ?? null,
        updatedAt: change.updatedAt.toISOString(),
        location: {
          ...change.location,
          lastSyncedAt: change.location.lastSyncedAt?.toISOString() ?? null,
        },
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
