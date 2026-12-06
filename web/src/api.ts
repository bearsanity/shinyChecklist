import type { FilterPreset, MeResponse, ShiniesResponse, StatusMapResponse } from '@shiny/shared';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

async function request<T>(method: string, url: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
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
    request<ShiniesResponse>('GET', `/api/shinies${query ? `?${query}` : ''}`, undefined, signal),
  me: () => request<MeResponse>('GET', '/api/auth/me'),
  login: (email: string, password: string) =>
    request<{ user: { id: number; email: string } }>('POST', '/api/auth/login', { email, password }),
  register: (email: string, password: string, statuses?: Record<string, number>) =>
    request<{ user: { id: number; email: string }; imported: number }>('POST', '/api/auth/register', {
      email,
      password,
      statuses,
    }),
  logout: () => request<{ ok: true }>('POST', '/api/auth/logout', {}),
  statuses: () => request<StatusMapResponse>('GET', '/api/me/status'),
  putStatuses: (items: Array<{ pid: string; status: number }>, merge: 'overwrite' | 'max' = 'overwrite') =>
    request<{ updated: number; unknown: string[] }>('PUT', '/api/me/status', { items, merge }),
  presets: () => request<{ presets: FilterPreset[] }>('GET', '/api/me/filters'),
  putPresets: (presets: FilterPreset[]) => request<{ presets: FilterPreset[] }>('PUT', '/api/me/filters', { presets }),
};
