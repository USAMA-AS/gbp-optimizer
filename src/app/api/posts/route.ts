import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { listPosts, createPost } from "@/services/posts/post.service";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";
import type { PublishStatus } from "@prisma/client";

const VALID_STATUSES: PublishStatus[] = [
  "draft",
  "needs_review",
  "approved",
  "published",
  "failed",
];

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
    const locationId = searchParams.get("locationId");
    const publishStatus = searchParams.get("publishStatus") as PublishStatus | null;

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    if (publishStatus && !VALID_STATUSES.includes(publishStatus)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid publishStatus" } },
        { status: 400 }
      );
    }

    await requireLocationForUser(locationId, session.user.id);
    const posts = await listPosts(locationId, {
      publishStatus: publishStatus ?? undefined,
    });

    return NextResponse.json({
      data: posts.map((p) => ({
        ...p,
        publishedAt: p.publishedAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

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

    const post = await createPost(locationId, session.user.id, {
      title: body.title ?? "Untitled post",
      body: body.body ?? null,
      postType: body.postType ?? "standard",
    });

    return NextResponse.json({
      data: {
        ...post,
        publishedAt: post.publishedAt?.toISOString() ?? null,
        createdAt: post.createdAt.toISOString(),
        updatedAt: post.updatedAt.toISOString(),
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
