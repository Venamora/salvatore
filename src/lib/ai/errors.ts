import { apiError, type ApiErrorCode } from "@/lib/api/response";

export type AIServiceErrorCode =
  | "RATE_LIMITED"
  | "AI_UNAVAILABLE"
  | "AI_PARSE_FAILED";

export class AIServiceError extends Error {
  readonly code: AIServiceErrorCode;
  readonly status: number;

  constructor(code: AIServiceErrorCode, message: string, status: number) {
    super(message);
    this.name = "AIServiceError";
    this.code = code;
    this.status = status;
  }
}

export function mapAiErrorToResponse(error: unknown) {
  if (error instanceof AIServiceError) {
    const apiCode: ApiErrorCode =
      error.code === "RATE_LIMITED"
        ? "RATE_LIMITED"
        : error.code === "AI_PARSE_FAILED"
          ? "VALIDATION_ERROR"
          : "AI_UNAVAILABLE";
    return apiError(apiCode, error.message, error.status);
  }

  return apiError(
    "AI_UNAVAILABLE",
    "AI parsing is temporarily unavailable. You can continue in Manual mode.",
    503,
  );
}
