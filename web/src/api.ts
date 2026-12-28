import type { Checklist, StatusItem, FilterPreset, MeResponse, ShiniesResponse, StatusMapResponse } from '@shiny/shared';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

async function request<T>(
  method: string,
  url: string,
  body?: unknown,
  opts: { signal?: AbortSignal; keepalive?: boolean } = {},
): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    // the page URL can hold a long search; sending it again as the referrer could exceed the header limit
    referrerPolicy: 'no-referrer',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...opts,
  });
  if (!res.ok) {
    let code = `http_${res.status}`;
    try {
      code = ((await res.json()) as { error?: string }).error ?? code;
    } catch {
      /* not json */
    }
    throw new ApiError(res.status, code);
  }
  return (await res.json()) as T;
}

export const api = {
  shinies: (query: string, signal?: AbortSignal) =>
    request<ShiniesResponse>('GET', `/api/shinies${query ? `?${query}` : ''}`, undefined, { signal }),
  me: () => request<MeResponse>('GET', '/api/auth/me'),
  login: (email: string, password: string) =>
    request<{ user: { id: number; email: string } }>('POST', '/api/auth/login', { email, password }),
  register: (email: string, password: string, items?: StatusItem[]) =>
    request<{ user: { id: number; email: string }; imported: number }>('POST', '/api/auth/register', {
      email,
      password,
      items,
    }),
  logout: () => request<{ ok: true }>('POST', '/api/auth/logout', {}),
  statuses: (checklist: Checklist) =>
    request<StatusMapResponse>('GET', `/api/me/status?checklist=${checklist}`),
  putStatuses: (items: StatusItem[], merge: 'overwrite' | 'max' = 'overwrite') =>
    request<{ updated: number; unknown: string[] }>('PUT', '/api/me/status', { items, merge }),
  /**
   * Click sync. keepalive lets the request finish after the tab closes; the browser caps such bodies at
   * 64 KiB, so bulk imports must use putStatuses.
   */
  syncStatuses: (items: StatusItem[]) =>
    request<{ updated: number; unknown: string[] }>('PUT', '/api/me/status', { items }, { keepalive: true }),
  presets: () => request<{ presets: FilterPreset[] }>('GET', '/api/me/filters'),
  putPresets: (presets: FilterPreset[]) => request<{ presets: FilterPreset[] }>('PUT', '/api/me/filters', { presets }),
};
