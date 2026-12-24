import { expect, it, vi } from 'vitest';

it('drops "met" entries saved by version 1 and keeps every caught and lucky one', async () => {
  const store = new Map<string, string>([
    [
      'shiny.status',
      JSON.stringify({ state: { statuses: { pm1: 1, pm4: 2, pm7: 3, pm25: 2 }, importedAt: '2026-12-01' }, version: 1 }),
    ],
  ]);
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', { localStorage });
  const { useLocalStatus } = await import('./localStatus');
  expect(useLocalStatus.getState()).toMatchObject({ statuses: { pm4: 2, pm7: 3, pm25: 2 }, importedAt: '2026-12-01' });
  const saved = JSON.parse(store.get('shiny.status')!);
  expect(saved).toMatchObject({ version: 2, state: { statuses: { pm4: 2, pm7: 3, pm25: 2 } } });
  expect(saved.state.statuses).not.toHaveProperty('pm1');
  vi.unstubAllGlobals();
});
