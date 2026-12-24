import { env } from './config.js';

export class CommerceApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly code?: string) {
    super(message);
    this.name = 'CommerceApiError';
  }
}

export async function commerceRequest<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(new URL(path, env.COMMERCE_API_URL), {
    ...init,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      ...(init.headers ?? {})
    },
    signal: AbortSignal.timeout(12_000)
  });

  const body = await response.json().catch(() => ({})) as any;
  if (!response.ok) {
    throw new CommerceApiError(response.status, body?.error?.message ?? `Commerce API returned ${response.status}`, body?.error?.code);
  }
  return body as T;
}

export async function validateToken(token: string): Promise<boolean> {
  try {
    await commerceRequest(token, '/api/auth/me');
    return true;
  } catch {
    return false;
  }
}
