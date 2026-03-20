import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { listChangesForUser } from "@/services/changelog/changelog.service";
import { handleApiError } from "@/lib/errors";
import type { ChangelogEntityType, ChangelogActionType, PublishResult } from "@prisma/client";

const ENTITY_TYPES: ChangelogEntityType[] = [
  "recommendation",
  "business_description",
  "service",
  "post",
  "review_response",
  "attribute",
  "category",
  "hours",
  "contact",
];
const ACTION_TYPES: ChangelogActionType[] = [
  "submitted",
  "approved",
  "rejected",
  "request_changes",
  "create",
  "update",
  "delete",
];
const PUBLISH_RESULTS: PublishResult[] = ["success", "failed", "pending", "partially_applied"];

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
    const locationId = searchParams.get("locationId") ?? undefined;
    const entityType = searchParams.get("entityType") as ChangelogEntityType | null;
    const actionType = searchParams.get("actionType") as ChangelogActionType | null;
    const publishResult = searchParams.get("publishResult") as PublishResult | null;
    const userId = searchParams.get("userId") ?? undefined;
    const dateFrom = searchParams.get("dateFrom") ?? undefined;
    const dateTo = searchParams.get("dateTo") ?? undefined;
    const limit = parseInt(searchParams.get("limit") ?? "50", 10) || 50;
    const offset = parseInt(searchParams.get("offset") ?? "0", 10) || 0;

    if (entityType && !ENTITY_TYPES.includes(entityType)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid entityType" } },
        { status: 400 }
      );
    }
    if (actionType && !ACTION_TYPES.includes(actionType)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid actionType" } },
        { status: 400 }
      );
    }
    if (publishResult && !PUBLISH_RESULTS.includes(publishResult)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid publishResult" } },
        { status: 400 }
      );
    }

    const items = await listChangesForUser(session.user.id, {
      locationId,
      entityType: entityType ?? undefined,
      actionType: actionType ?? undefined,
      publishResult: publishResult ?? undefined,
      userId: userId ?? undefined,
      dateFrom,
      dateTo,
      limit,
      offset,
    });

    return NextResponse.json({
      data: items.map((c) => ({
        ...c,
        previousValueJson: c.previousValueJson,
        newValueJson: c.newValueJson,
        createdAt: c.createdAt.toISOString(),
        publishedAt: c.publishedAt?.toISOString() ?? null,
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
