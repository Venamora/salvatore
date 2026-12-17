import { GoogleGenAI } from "@google/genai";
import { AIServiceError } from "./errors";
import {
  buildParseTransactionUserPrompt,
  PARSE_TRANSACTION_RESPONSE_SCHEMA,
  PARSE_TRANSACTION_SYSTEM_INSTRUCTION,
  type ParseTransactionPromptContext,
} from "./prompts";
import { sanitizeParsedDraft } from "./sanitize";
import { type ParseTextResult, rawAiParsedTransactionSchema } from "./schemas";
import type { AIService } from "./ai-service";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const AI_TIMEOUT_MS = 15_000;

function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; code?: number; message?: string };
  if (err.status === 429 || err.code === 429) return true;
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  );
}

export class GeminiAIService implements AIService {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(options?: { apiKey?: string; model?: string }) {
    this.apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY ?? "";
    this.model =
      options?.model ?? process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL;
  }

  async parseTransactionText(
    input: ParseTransactionPromptContext,
  ): Promise<ParseTextResult> {
    if (!this.apiKey) {
      throw new AIServiceError(
        "AI_UNAVAILABLE",
        "Gemini API key is not configured. Continue in Manual mode or set GEMINI_API_KEY in .env.",
        503,
      );
    }

    const ai = new GoogleGenAI({ apiKey: this.apiKey });

    let responseText: string | undefined;
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: this.model,
          contents: buildParseTransactionUserPrompt(input),
          config: {
            systemInstruction: PARSE_TRANSACTION_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: PARSE_TRANSACTION_RESPONSE_SCHEMA,
            temperature: 0.1,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("AI_TIMEOUT")), AI_TIMEOUT_MS),
        ),
      ]);

      responseText = response.text;
    } catch (error) {
      if (isRateLimitError(error)) {
        throw new AIServiceError(
          "RATE_LIMITED",
          "Gemini Free Tier rate limit reached. Wait a moment or continue in Manual mode.",
          429,
        );
      }

      console.error("Gemini parseTransactionText error:", error);
      throw new AIServiceError(
        "AI_UNAVAILABLE",
        "AI service is temporarily unavailable. You can continue in Manual mode.",
        503,
      );
    }

    if (!responseText) {
      throw new AIServiceError(
        "AI_PARSE_FAILED",
        "AI returned an empty response. Try rephrasing or continue in Manual mode.",
        422,
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(responseText);
    } catch {
      throw new AIServiceError(
        "AI_PARSE_FAILED",
        "AI response could not be parsed. Try again or continue in Manual mode.",
        422,
      );
    }

    const validated = rawAiParsedTransactionSchema.safeParse(json);
    if (!validated.success) {
      throw new AIServiceError(
        "AI_PARSE_FAILED",
        "AI returned an unexpected format. Try again or continue in Manual mode.",
        422,
      );
    }

    return sanitizeParsedDraft(validated.data, {
      nowIsoWib: input.nowIsoWib,
      wallets: input.wallets,
      defaultWalletId: input.defaultWalletId,
      categories: input.categories,
    });
  }
}
