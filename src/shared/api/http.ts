import { ApiError } from './api-error.ts';

const BASE_URL = '/api/v1';
const TIMEOUT_MS = 15_000;

export interface ApiRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: object;
  /** Lets the request finish when the page is closed or reloaded meanwhile. */
  keepalive?: boolean;
}

/** Sends one request. Resolves to the parsed body, or to null when there is none. */
export async function send(
  { method, path, body, keepalive }: ApiRequest,
  accessToken?: string | null,
): Promise<unknown> {
  const headers = new Headers();
  if (body) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  let response: Response;
  let text: string;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      keepalive,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw await ApiError.of(response);
    text = await response.text();
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(0, 'NETWORK_ERROR');
  }
  return text ? (JSON.parse(text) as unknown) : null;
}
