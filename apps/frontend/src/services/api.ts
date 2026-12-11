export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

function getCookie(name: string): string | null {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1] ?? '') : null;
}

let inMemoryCsrf: string | null = null;

export function setCsrfToken(token: string | null) {
  inMemoryCsrf = token;
}

/**
 * Parse a decimal INR string (e.g. "2934.60") into an exact integer-paisa string
 * without IEEE-754 floating-point multiplication.
 */
export function parseRupeesToPaiseString(raw: string): string {
  const trimmed = raw.trim() || '0';
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) {
    throw new Error('Please enter a valid monetary amount (up to 2 decimal places).');
  }
  const sign = match[1] === '-' ? -1n : 1n;
  const rupees = BigInt(match[2] ?? '0');
  const paise = BigInt((match[3] ?? '').padEnd(2, '0'));
  return (sign * (rupees * 100n + paise)).toString();
}

export class ApiError extends Error {
  status: number;
  details?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status: number,
    details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers ?? {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getCookie('coreshift_csrf') ?? inMemoryCsrf;
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const res = await fetch(apiUrl(path), {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let details: Array<{ path: string; message: string }> | undefined;
    try {
      const payload = (await res.json()) as {
        error?: string;
        details?: Array<{ path: string; message: string }>;
      };
      if (payload.error) message = payload.error;
      if (payload.details) details = payload.details;
    } catch {
      // ignore non-json error bodies
    }
    throw new ApiError(message, res.status, details);
  }

  return (await res.json()) as T;
}
