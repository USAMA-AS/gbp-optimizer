import { openAiProvider } from "./openai-provider";
import { stubProvider } from "./stub-provider";
import type { IAiProvider } from "./ai-provider.types";

/**
 * Resolves the active AI provider. Uses OpenAI when configured, otherwise stub.
 */
export function getAiProvider(): IAiProvider {
  return openAiProvider.isAvailable() ? openAiProvider : stubProvider;
}
