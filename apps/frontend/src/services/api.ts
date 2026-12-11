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

  const res = await fetch(path, {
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
