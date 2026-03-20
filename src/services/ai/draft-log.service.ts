import { prisma } from "@/lib/db";
import type { PromptContextInput } from "./prompt-context";
import { buildLoggableContext } from "./prompt-context";

export type DraftType =
  | "business_description"
  | "service_description"
  | "post"
  | "review_response"
  | "recommendation_rationale";

export interface LogDraftParams {
  draftType: DraftType;
  entityType: string;
  entityId: string | null;
  locationId: string;
  userId: string;
  modelUsed: string;
  promptContext: PromptContextInput;
  outputText: string;
}

export async function logAiDraft(params: LogDraftParams): Promise<void> {
  const preview =
    params.outputText.length > 450
      ? params.outputText.slice(0, 450) + "…"
      : params.outputText;

  await prisma.aiGenerationLog.create({
    data: {
      draftType: params.draftType,
      entityType: params.entityType,
      entityId: params.entityId,
      locationId: params.locationId,
      userId: params.userId,
      modelUsed: params.modelUsed,
      promptContextJson: buildLoggableContext(params.promptContext) as object,
      outputPreview: preview,
    },
  });
}
