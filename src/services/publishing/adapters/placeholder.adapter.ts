/**
 * Placeholder adapters for entity types not yet fully implemented.
 * Return pending/not_supported so we can log and handle gracefully.
 */

import type { PublishContext, PublishAttemptResult } from "../types";

export async function publishServicePlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Service publishing not yet implemented. API integration in progress.",
  };
}

export async function publishPostPlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Post publishing not yet implemented. API integration in progress.",
  };
}

export async function publishReviewResponsePlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Review response publishing not yet implemented. API integration in progress.",
  };
}

export async function publishAttributePlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Attribute publishing not yet implemented. API integration in progress.",
  };
}

export async function publishCategoryPlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Category publishing not yet implemented. API integration in progress.",
  };
}

export async function publishMediaPlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Media publishing not yet implemented. API integration in progress.",
  };
}

export async function publishCoreInfoPlaceholder(_ctx: PublishContext): Promise<PublishAttemptResult> {
  return {
    success: false,
    publishResult: "pending",
    error: "Core info (phone, website, address, hours) publishing not yet implemented. API integration in progress.",
  };
}
