import { prisma } from "@/lib/db";
import type { PublishStatus } from "@prisma/client";

export interface ListPostsFilters {
  publishStatus?: PublishStatus | PublishStatus[];
}

export async function listPosts(
  locationId: string,
  filters?: ListPostsFilters
) {
  const where: Record<string, unknown> = { locationId };
  if (filters?.publishStatus != null) {
    if (Array.isArray(filters.publishStatus)) {
      where.publishStatus = { in: filters.publishStatus };
    } else {
      where.publishStatus = filters.publishStatus;
    }
  }
  return prisma.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      postType: true,
      title: true,
      body: true,
      ctaType: true,
      ctaUrl: true,
      publishStatus: true,
      publishedAt: true,
      createdAt: true,
    },
  });
}

export async function getPostById(postId: string, userId: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      location: {
        select: {
          id: true,
          locationName: true,
          businessAccount: { select: { accountName: true } },
        },
      },
      approvedByUser: { select: { id: true, name: true, email: true } },
      rejectedByUser: { select: { id: true, name: true, email: true } },
    },
  });
  if (!post) return null;
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(post.locationId, userId);
  return post;
}

export async function createPost(
  locationId: string,
  userId: string,
  data: { title?: string; body?: string; postType?: "standard" | "offer" | "event" | "alert" }
) {
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(locationId, userId);

  return prisma.post.create({
    data: {
      locationId,
      title: data.title ?? null,
      body: data.body ?? null,
      postType: data.postType ?? "standard",
      publishStatus: "draft",
    },
  });
}

export async function updatePost(
  postId: string,
  userId: string,
  data: { title?: string; body?: string; postType?: string; ctaType?: string; ctaUrl?: string }
) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { locationId: true, publishStatus: true },
  });
  if (!post) return null;
  const { requireLocationForUser } = await import("@/services/recommendations/analysis-data-loader");
  await requireLocationForUser(post.locationId, userId);

  if (post.publishStatus === "published") {
    throw new Error("Cannot edit a published post");
  }

  return prisma.post.update({
    where: { id: postId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.body !== undefined && { body: data.body }),
      ...(data.postType !== undefined && { postType: data.postType as "standard" | "offer" | "event" | "alert" }),
      ...(data.ctaType !== undefined && { ctaType: data.ctaType as "call" | "book" | "order" | "learn_more" }),
      ...(data.ctaUrl !== undefined && { ctaUrl: data.ctaUrl }),
    },
  });
}
