/**
 * AI provider abstraction for modular model/provider switching.
 */

export interface AiCompletionOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AiCompletionResult {
  text: string;
  modelUsed: string;
  finishReason?: string;
}

export interface IAiProvider {
  /** Generate completion from messages. Returns null if provider unavailable. */
  complete(
    messages: Array<{ role: "system" | "user"; content: string }>,
    options?: AiCompletionOptions
  ): Promise<AiCompletionResult | null>;

  /** Whether the provider is configured and available */
  isAvailable(): boolean;
}
