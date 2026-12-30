import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

/** The backend in tests. A test adds the answers it needs with `server.use(...)`. */
export const server = setupServer();

type Method = 'get' | 'post' | 'patch';

const url = (path: string) => `*/api/v1${path}`;

/** Answers with JSON or, without a body, with an empty response. Returns the bodies received. */
export function answer(
  method: Method,
  path: string,
  status: number,
  body?: object,
  headers?: Record<string, string>,
): unknown[] {
  const received: unknown[] = [];
  server.use(
    http[method](url(path), async ({ request }) => {
      const text = await request.text();
      received.push(text ? JSON.parse(text) : null);
      return body
        ? HttpResponse.json(body, { status, headers })
        : new HttpResponse(null, { status, headers });
    }),
  );
  return received;
}

export const refuse = (
  method: Method,
  path: string,
  statusCode: number,
  code: string,
  details?: { field: string; code: string }[],
) => answer(method, path, statusCode, { statusCode, code, message: 'For developers', details });
