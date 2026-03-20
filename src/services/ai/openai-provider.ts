import OpenAI from "openai";
import type { IAiProvider, AiCompletionOptions, AiCompletionResult } from "./ai-provider.types";

const DEFAULT_MODEL = "gpt-4o-mini";
const DEFAULT_MAX_TOKENS = 1024;
const DEFAULT_TEMPERATURE = 0.7;

function resolveModel(options?: AiCompletionOptions): string {
  return options?.model ?? process.env.AI_MODEL ?? DEFAULT_MODEL;
}

let client: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (client) return client;
  const key = process.env.OPENAI_API_KEY;
  if (!key?.trim()) return null;
  client = new OpenAI({ apiKey: key });
  return client;
}

export const openAiProvider: IAiProvider = {
  isAvailable() {
    return !!process.env.OPENAI_API_KEY?.trim();
  },

  async complete(messages, options?: AiCompletionOptions): Promise<AiCompletionResult | null> {
    const c = getClient();
    if (!c) return null;

    const model = resolveModel(options);

    try {
      const response = await c.chat.completions.create({
        model,
        messages,
        max_tokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
        temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
      });

      const choice = response.choices?.[0];
      const text = choice?.message?.content?.trim();

      if (!text) return null;

      return {
        text,
        modelUsed: response.model ?? model,
        finishReason: choice?.finish_reason ?? undefined,
      };
    } catch {
      return null;
    }
  },
};
