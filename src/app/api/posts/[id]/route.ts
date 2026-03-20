import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getPostById, updatePost } from "@/services/posts/post.service";
import { handleApiError } from "@/lib/errors";

function serializePost(post: NonNullable<Awaited<ReturnType<typeof getPostById>>>) {
  return {
    ...post,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    approvedAt: post.approvedAt?.toISOString() ?? null,
    rejectedAt: post.rejectedAt?.toISOString() ?? null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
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
    const post = await getPostById(id, session.user.id);

    if (!post) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Post not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: serializePost(post) });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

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

    const updated = await updatePost(id, session.user.id, {
      title: body.title,
      body: body.body,
      postType: body.postType,
      ctaType: body.ctaType,
      ctaUrl: body.ctaUrl,
    });

    if (!updated) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Post not found" } },
        { status: 404 }
      );
    }

    const post = await getPostById(id, session.user.id);
    return NextResponse.json({ data: post ? serializePost(post) : updated });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
