import type { IAiProvider, AiCompletionResult } from "./ai-provider.types";

/**
 * Stub provider used when no API key is configured.
 * Returns placeholder content so the app can run without AI.
 */
export const stubProvider: IAiProvider = {
  isAvailable() {
    return true;
  },

  async complete(messages): Promise<AiCompletionResult | null> {
    const lastUser = messages.filter((m) => m.role === "user").pop();
    const content = lastUser?.content ?? "";

    if (content.toLowerCase().includes("review") || content.toLowerCase().includes("response")) {
      return {
        text: "Thank you for your feedback. We appreciate you taking the time to share your experience and value your input. Please let us know if there's anything we can do to improve.",
        modelUsed: "stub",
        finishReason: "stop",
      };
    }
    if (content.toLowerCase().includes("description") || content.toLowerCase().includes("business")) {
      return {
        text: "[AI draft - configure OPENAI_API_KEY for real generation] Describe your business, services, and what makes you unique. Include your location and key offerings.",
        modelUsed: "stub",
        finishReason: "stop",
      };
    }
    if (content.toLowerCase().includes("service")) {
      return {
        text: "[AI draft - configure OPENAI_API_KEY for real generation] A detailed description of this service, including what it involves and benefits for the customer.",
        modelUsed: "stub",
        finishReason: "stop",
      };
    }
    if (content.toLowerCase().includes("post")) {
      return {
        text: "Check out what's new\n[AI draft - configure OPENAI_API_KEY for real generation] Engaging post content that highlights your business and encourages customer engagement.",
        modelUsed: "stub",
        finishReason: "stop",
      };
    }
    if (content.toLowerCase().includes("rationale")) {
      return {
        text: "[AI draft - configure OPENAI_API_KEY for real generation] Clear rationale explaining the business impact and benefits of this recommendation.",
        modelUsed: "stub",
        finishReason: "stop",
      };
    }

    return {
      text: "[AI draft - configure OPENAI_API_KEY for real generation] Generated content would appear here.",
      modelUsed: "stub",
      finishReason: "stop",
    };
  },
};
