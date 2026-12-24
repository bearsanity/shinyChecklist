import { describe, expect, it } from 'vitest';
import { STATUS_PRESETS, type ShinyGroup, type ShinyItem } from '@shiny/shared';
import { applyStatusFilter, computeStats } from './stats';

const it_ = (pid: string) => ({ pid }) as ShinyItem;
const groups: ShinyGroup[] = [
  { key: 'a', label: 'a', familyDex: 1, items: [it_('pm1'), it_('pm2')] },
  { key: 'b', label: 'b', familyDex: 4, items: [it_('pm4'), it_('pm5')] },
];
const statuses = { pm2: 2, pm4: 3 };

const pids = (g: ShinyGroup) => g.items.map((i) => i.pid);

describe('stats', () => {
  it('counts lucky as caught too', () => {
    const s = computeStats(groups.flatMap((g) => g.items), statuses);
    expect(s).toEqual({ total: 4, byStatus: { 0: 2, 2: 1, 3: 1 }, caught: 2, lucky: 1, caughtPct: 50, luckyPct: 25 });
    expect(computeStats([], {}).caughtPct).toBe(0);
  });
  it('filters by status and drops empty groups', () => {
    expect(applyStatusFilter(groups, statuses, { status: [...STATUS_PRESETS.missing] }).map(pids)).toEqual([['pm1'], ['pm5']]);
    expect(applyStatusFilter(groups, statuses, { status: [...STATUS_PRESETS.caught] }).map(pids)).toEqual([['pm2'], ['pm4']]);
    expect(applyStatusFilter(groups, statuses, { status: [3] }).map(pids)).toEqual([['pm4']]);
    expect(applyStatusFilter(groups, statuses, { status: [] })).toBe(groups);
  });
});
