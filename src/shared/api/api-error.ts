import { z } from 'zod';

export const fieldErrors = z.array(z.object({ field: z.string(), code: z.string() }));

const errorBody = z.object({
  code: z.string(),
  details: fieldErrors.optional(),
});

export type FieldError = { field: string; code: string };

/** A request that failed: the server refused it, or it did not get an answer. */
export class ApiError extends Error {
  /** The HTTP status; 0 when there was no answer. */
  readonly status: number;
  /** The backend's stable code, or NETWORK_ERROR or SERVER_ERROR. */
  readonly code: string;
  /** For VALIDATION_FAILED: the fields that failed. */
  readonly details: FieldError[];
  /** For TOO_MANY_REQUESTS: when to try again, in seconds. */
  readonly retryAfter: number | null;

  constructor(
    status: number,
    code: string,
    {
      details = [],
      retryAfter = null,
    }: { details?: FieldError[]; retryAfter?: number | null } = {},
  ) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }

  static async of(response: Response): Promise<ApiError> {
    // A proxy in front of the backend may answer with something other than JSON.
    const body = errorBody.safeParse(await response.json().catch(() => null));
    if (!body.success) return new ApiError(response.status, 'SERVER_ERROR');
    const retryAfter = Number(response.headers.get('Retry-After'));
    return new ApiError(response.status, body.data.code, {
      details: body.data.details,
      retryAfter: retryAfter > 0 ? retryAfter : null,
    });
  }
}
