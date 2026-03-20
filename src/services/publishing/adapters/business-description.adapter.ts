/**
 * Google Business Profile adapter for publishing business description.
 * Uses locations.patch with profile.description updateMask.
 */

import { getValidAccessToken } from "@/services/google/token-manager";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";
import type { PublishContext, PublishAttemptResult } from "../types";

const BUSINESS_INFO_BASE = "https://mybusinessbusinessinformation.googleapis.com/v1";

export async function publishBusinessDescription(
  ctx: PublishContext
): Promise<PublishAttemptResult> {
  const description = extractDescription(ctx.proposedValueJson);
  if (description === null) {
    return {
      success: false,
      publishResult: "failed",
      error: "Invalid proposed value: missing description text",
    };
  }

  const locationName = ctx.accountExternalId && ctx.locationExternalId
    ? `accounts/${ctx.accountExternalId}/locations/${ctx.locationExternalId}`
    : ctx.locationName;

  const updateMask = "profile.description";
  const url = `${BUSINESS_INFO_BASE}/${locationName}?updateMask=${encodeURIComponent(updateMask)}`;

  try {
    const accessToken = await getValidAccessToken(ctx.connectionId);
    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: locationName,
        profile: { description },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      logger.error("GBP PATCH description failed", { url, status: res.status, body });
      if (res.status === 401) {
        throw Errors.BadRequest("Google token expired or invalid. Try reconnecting.");
      }
      if (res.status === 403) {
        throw Errors.Forbidden("Missing Business Profile API access or scope.");
      }
      return {
        success: false,
        publishResult: "failed",
        error: `Google API error: ${res.status} ${body.slice(0, 200)}`,
      };
    }

    return { success: true, publishResult: "success" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.error("Publish business description error", { error: msg, recommendationId: ctx.recommendationId });
    return {
      success: false,
      publishResult: "failed",
      error: msg,
    };
  }
}

function extractDescription(proposed: unknown): string | null {
  if (!proposed || typeof proposed !== "object") return null;
  const o = proposed as Record<string, unknown>;
  for (const key of ["description", "text", "currentText", "newText", "proposedText"]) {
    if (typeof o[key] === "string" && (o[key] as string).trim()) {
      return (o[key] as string).trim();
    }
  }
  return null;
}
