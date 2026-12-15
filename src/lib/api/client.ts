import type {
  ApiErrorCode,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
} from "./response";

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * Typed fetch wrapper for Salvatore's REST Route Handlers (/api/*).
 * Unwraps standard `{ data }` envelopes and throws `ApiClientError` on failure.
 */
export async function apiFetch<T>(
  input: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;
  const resolvedHeaders = new Headers(headers);

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData || typeof body === "string") {
      serializedBody = body;
    } else {
      if (!resolvedHeaders.has("Content-Type")) {
        resolvedHeaders.set("Content-Type", "application/json");
      }
      serializedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(input, {
    ...rest,
    headers: resolvedHeaders,
    body: serializedBody,
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope
    | null;

  if (!response.ok) {
    if (payload && "error" in payload) {
      throw new ApiClientError(
        payload.error.code,
        payload.error.message,
        response.status,
        payload.error.details,
      );
    }

    throw new ApiClientError(
      "INTERNAL_ERROR",
      `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  if (!payload || !("data" in payload)) {
    throw new ApiClientError(
      "INTERNAL_ERROR",
      "Unexpected empty response payload.",
      response.status,
    );
  }

  return payload.data;
}
