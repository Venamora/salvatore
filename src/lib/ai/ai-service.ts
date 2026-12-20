import { GeminiAIService } from "./gemini-provider";
import type { ParseTransactionPromptContext } from "./prompts";
import type { ParseTextResult } from "./schemas";

export interface AIService {
  parseTransactionText(
    input: ParseTransactionPromptContext,
  ): Promise<ParseTextResult>;
}

let cachedService: AIService | null = null;

export function getAIService(): AIService {
  if (!cachedService) {
    cachedService = new GeminiAIService();
  }
  return cachedService;
}
