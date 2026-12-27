import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { collectionState, StatusBatcher } from './statusSync';

const stubFetch = () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"updated":1,"unknown":[]}'));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('collectionState', () => {
  const remote = { data: undefined, isError: false };
  it('locks editing until /auth/me settles', () => {
    expect(collectionState({ isPending: true, signedIn: false }, remote)).toBe('loading');
  });
  it('is ready when signed out, whatever the (disabled) status query says', () => {
    expect(collectionState({ isPending: false, signedIn: false }, remote)).toBe('ready');
  });
  it('locks a signed-in user until statuses have loaded', () => {
    const me = { isPending: false, signedIn: true };
    expect(collectionState(me, remote)).toBe('loading');
    expect(collectionState(me, { data: undefined, isError: true })).toBe('error');
    expect(collectionState(me, { data: {}, isError: false })).toBe('ready');
    // a failed background refetch keeps the loaded data
    expect(collectionState(me, { data: {}, isError: true })).toBe('ready');
  });
});

describe('click sync', () => {
  it('sends one coalesced keepalive PUT, immediately when flushed on pagehide', async () => {
    vi.useFakeTimers();
    const fetch = stubFetch();
    const b = new StatusBatcher(api.syncStatuses, () => {});
    b.queue('normal', 'pm1', 2);
    b.queue('normal', 'pm1', 3);
    b.queue('xxs', 'pm1', 2);
    await b.flush();
    vi.advanceTimersByTime(1000);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [, init] = fetch.mock.calls[0];
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(init.body as string).items).toEqual([
      { checklist: 'normal', pid: 'pm1', status: 3 },
      { checklist: 'xxs', pid: 'pm1', status: 2 },
    ]);
  });

  it('does not use keepalive for bulk imports (64 KiB limit)', async () => {
    const fetch = stubFetch();
    await api.putStatuses([{ pid: 'pm1', status: 2 }], 'max');
    expect(fetch.mock.calls[0][1].keepalive).toBeFalsy();
  });

  it('reports a failed save', async () => {
    const onError = vi.fn();
    const b = new StatusBatcher(() => Promise.reject(new Error('offline')), onError);
    b.queue('normal', 'pm1', 2);
    await b.flush();
    expect(onError).toHaveBeenCalledOnce();
  });
});
