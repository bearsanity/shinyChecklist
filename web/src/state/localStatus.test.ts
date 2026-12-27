import { expect, it, vi } from 'vitest';

it('drops "met" entries saved by version 1 and moves the rest to the normal checklist', async () => {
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
  const { localItems, useLocalStatus } = await import('./localStatus');
  const normal = { pm4: 2, pm7: 3, pm25: 2 };
  expect(useLocalStatus.getState()).toMatchObject({ checklists: { normal, xxs: {}, xxl: {} }, importedAt: '2026-12-01' });
  const saved = JSON.parse(store.get('shiny.status')!);
  expect(saved).toEqual({ version: 3, state: { checklists: { normal, xxs: {}, xxl: {} }, importedAt: '2026-12-01' } });

  // the lists are independent
  useLocalStatus.getState().setStatus('xxs', 'pm4', 3);
  useLocalStatus.getState().setStatus('normal', 'pm4', 0);
  const { checklists } = useLocalStatus.getState();
  expect(checklists).toEqual({ normal: { pm7: 3, pm25: 2 }, xxs: { pm4: 3 }, xxl: {} });
  expect(localItems(checklists)).toHaveLength(3);
  expect(localItems(checklists)).toContainEqual({ checklist: 'xxs', pid: 'pm4', status: 3 });
  vi.unstubAllGlobals();
});
