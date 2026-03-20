/**
 * AI-assisted draft generation for GBP optimization tasks.
 * All outputs are draft/suggested content; human editing required before approval.
 * No direct publish from generation—all content flows through approval workflow.
 */

import { getAiProvider } from "./ai-provider";
import {
  buildLocationContext,
  buildEnrichedContext,
  type PromptContextInput,
} from "./prompt-context";
import { logAiDraft } from "./draft-log.service";
import { loadLocationAnalysisInput } from "@/services/recommendations/analysis-data-loader";
import { loadRecentProfileData } from "./context-loader";
import type { DraftTone } from "@prisma/client";

const SYSTEM_BASE =
  "You are a helpful assistant for local business marketing and Google Business Profile optimization. " +
  "Write concise, professional content suitable for GBP. Do not include markdown, headers, or extra formatting. " +
  "Output only the requested content, nothing else.";

export interface DraftBusinessDescriptionResult {
  text: string;
  modelUsed: string;
}

export async function draftBusinessDescription(
  locationId: string,
  userId: string
): Promise<DraftBusinessDescriptionResult | null> {
  const [location, recentProfile] = await Promise.all([
    loadLocationAnalysisInput(locationId, userId),
    loadRecentProfileData(locationId, userId),
  ]);
  if (!location) return null;

  const contextInput: PromptContextInput = { location, recentProfile };
  const context = buildEnrichedContext(contextInput);
  const currentDesc = location.businessDescription?.currentText?.trim();
  const refineHint = currentDesc
    ? ` The business already has a description; consider refining or improving it while preserving strengths.`
    : "";

  const provider = getAiProvider();
  const result = await provider.complete(
    [
      { role: "system", content: SYSTEM_BASE },
      {
        role: "user",
        content: `Given this business context, write an engaging business description (150-750 chars, ideal for GBP). Focus on: what makes this business unique, key services/categories, and value proposition. Match the tone to the business type.${refineHint}\n\n${context}`,
      },
    ],
    { maxTokens: 400 }
  );

  if (!result) return null;

  await logAiDraft({
    draftType: "business_description",
    entityType: "business_description",
    entityId: null,
    locationId,
    userId,
    modelUsed: result.modelUsed,
    promptContext: contextInput,
    outputText: result.text,
  });

  return { text: result.text, modelUsed: result.modelUsed };
}

export interface DraftServiceDescriptionResult {
  text: string;
  modelUsed: string;
}

export async function draftServiceDescription(
  locationId: string,
  serviceId: string,
  serviceName: string,
  categoryGroup: string | null,
  userId: string
): Promise<DraftServiceDescriptionResult | null> {
  const [location, recentProfile] = await Promise.all([
    loadLocationAnalysisInput(locationId, userId),
    loadRecentProfileData(locationId, userId),
  ]);
  if (!location) return null;

  const otherServices = location.services
    .filter((s) => s.serviceName !== serviceName && s.status === "active")
    .map((s) => s.serviceName)
    .slice(0, 5);
  const contextInput: PromptContextInput = {
    location,
    recentProfile,
    extra: { serviceName, categoryGroup, otherServices },
  };
  const context = buildEnrichedContext(contextInput);
  const otherHint =
    otherServices.length > 0
      ? ` Other services to align with: ${otherServices.join(", ")}.`
      : "";

  const provider = getAiProvider();
  const result = await provider.complete(
    [
      { role: "system", content: SYSTEM_BASE },
      {
        role: "user",
        content: `Write a concise service description (50-300 chars) for "${serviceName}"${categoryGroup ? ` (category: ${categoryGroup})` : ""}. Include what the service involves and benefits. Keep tone consistent with the business.${otherHint}\n\n${context}`,
      },
    ],
    { maxTokens: 200 }
  );

  if (!result) return null;

  await logAiDraft({
    draftType: "service_description",
    entityType: "service",
    entityId: serviceId,
    locationId,
    userId,
    modelUsed: result.modelUsed,
    promptContext: contextInput,
    outputText: result.text,
  });

  return { text: result.text, modelUsed: result.modelUsed };
}

export interface DraftPostResult {
  title: string;
  body: string;
  modelUsed: string;
}

export async function draftPost(
  locationId: string,
  userId: string,
  options?: { postType?: string; topic?: string }
): Promise<DraftPostResult | null> {
  const [location, recentProfile] = await Promise.all([
    loadLocationAnalysisInput(locationId, userId),
    loadRecentProfileData(locationId, userId),
  ]);
  if (!location) return null;

  const contextInput: PromptContextInput = {
    location,
    recentProfile,
    extra: { postType: options?.postType, topic: options?.topic },
  };
  const context = buildEnrichedContext(contextInput);
  const postType = options?.postType ?? "standard";
  const topic = options?.topic ? ` Topic: ${options.topic}.` : "";

  const typeHint =
    postType === "offer"
      ? "Highlight a special offer or promotion."
      : postType === "event"
        ? "Announce an event with date/time if relevant."
        : postType === "alert"
          ? "Communicate an important update or notice."
          : "Share engaging content about the business.";

  const provider = getAiProvider();
  const result = await provider.complete(
    [
      { role: "system", content: SYSTEM_BASE },
      {
        role: "user",
        content: `Write a Google Business Profile post (${postType} type).${topic} ${typeHint} Include a short catchy title (under 60 chars) and body (100-300 chars). Match the business voice. Format your response as exactly two lines: first line = title, second line = body. No other text.\n\n${context}`,
      },
    ],
    { maxTokens: 250 }
  );

  if (!result) return null;

  const lines = result.text.trim().split("\n");
  const title = lines[0]?.trim().slice(0, 58) ?? "Post";
  const body = lines.slice(1).join("\n").trim() || result.text.trim().slice(0, 290);

  await logAiDraft({
    draftType: "post",
    entityType: "post",
    entityId: null,
    locationId,
    userId,
    modelUsed: result.modelUsed,
    promptContext: contextInput,
    outputText: `Title: ${title}\nBody: ${body}`,
  });

  return { title, body, modelUsed: result.modelUsed };
}

export interface DraftReviewResponseResult {
  text: string;
  modelUsed: string;
}

export async function draftReviewResponse(
  locationId: string,
  reviewId: string,
  reviewText: string | null,
  rating: number | null,
  userId: string,
  options?: { tone?: DraftTone }
): Promise<DraftReviewResponseResult | null> {
  const [location, recentProfile] = await Promise.all([
    loadLocationAnalysisInput(locationId, userId),
    loadRecentProfileData(locationId, userId),
  ]);
  if (!location) return null;

  const tone = options?.tone ?? "professional";
  const toneInstruction =
    tone === "empathetic"
      ? "Be warm and empathetic; acknowledge any concerns without being defensive."
      : tone === "friendly"
        ? "Be friendly and upbeat; thank them warmly; keep it conversational."
        : "Be professional and courteous; maintain a polished tone.";

  const contextInput: PromptContextInput = {
    location,
    recentProfile,
    extra: { reviewText, rating, tone },
  };
  const context = buildEnrichedContext(contextInput);

  const ratingHint =
    rating != null && rating <= 2
      ? " This is a lower-rated review; address concerns constructively and avoid defensiveness."
      : rating != null && rating >= 4
        ? " Thank them for the positive feedback and reinforce their experience."
        : "";

  const provider = getAiProvider();
  const result = await provider.complete(
    [
      {
        role: "system",
        content: SYSTEM_BASE + " Keep responses under 350 characters. Never apologize excessively or sound robotic.",
      },
      {
        role: "user",
        content: `Write a Google review response. ${toneInstruction}${ratingHint} Thank the customer, address their feedback briefly, invite them back. Do not be defensive or generic. Output only the response text.\n\nReview: ${reviewText ?? "(no text)"}${rating != null ? ` (${rating} stars)` : ""}\n\nContext:\n${context}`,
      },
    ],
    { maxTokens: 200 }
  );

  if (!result) return null;

  await logAiDraft({
    draftType: "review_response",
    entityType: "review",
    entityId: reviewId,
    locationId,
    userId,
    modelUsed: result.modelUsed,
    promptContext: contextInput,
    outputText: result.text,
  });

  return { text: result.text, modelUsed: result.modelUsed };
}

export interface DraftRationaleResult {
  text: string;
  modelUsed: string;
}

export async function draftRecommendationRationale(
  locationId: string,
  recommendationId: string,
  title: string,
  summary: string | null,
  currentRationale: string | null,
  recommendationType: string,
  userId: string
): Promise<DraftRationaleResult | null> {
  const [location, recentProfile] = await Promise.all([
    loadLocationAnalysisInput(locationId, userId),
    loadRecentProfileData(locationId, userId),
  ]);
  if (!location) return null;

  const contextInput: PromptContextInput = {
    location,
    recentProfile,
    extra: { title, summary, recommendationType, currentRationale },
  };
  const context = buildEnrichedContext(contextInput);

  const typeHint =
    recommendationType === "description"
      ? "Focus on how a strong description helps discovery and trust."
      : recommendationType === "post"
        ? "Focus on engagement and staying top-of-mind with customers."
        : recommendationType === "service"
          ? "Focus on clarity and helping customers understand offerings."
          : "Be specific about business impact and local SEO benefits.";

  const provider = getAiProvider();
  const result = await provider.complete(
    [
      { role: "system", content: SYSTEM_BASE },
      {
        role: "user",
        content: `Improve this recommendation rationale for a GBP optimization tool. ${typeHint} Keep it 1-3 sentences, professional. Explain why this change matters.\n\nRecommendation: ${title}\nType: ${recommendationType}\nSummary: ${summary ?? "—"}\nCurrent rationale: ${currentRationale ?? "(none)"}\n\nContext:\n${context}`,
      },
    ],
    { maxTokens: 150 }
  );

  if (!result) return null;

  await logAiDraft({
    draftType: "recommendation_rationale",
    entityType: "recommendation",
    entityId: recommendationId,
    locationId,
    userId,
    modelUsed: result.modelUsed,
    promptContext: contextInput,
    outputText: result.text,
  });

  return { text: result.text, modelUsed: result.modelUsed };
}
