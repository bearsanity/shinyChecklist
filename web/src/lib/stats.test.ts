import { describe, expect, it } from 'vitest';
import type { ShinyGroup, ShinyItem } from '@shiny/shared';
import { applyStatusFilter, computeStats } from './stats';

const it_ = (pid: string) => ({ pid }) as ShinyItem;
const groups: ShinyGroup[] = [
  { key: 'a', label: 'a', familyDex: 1, items: [it_('pm1'), it_('pm2')] },
  { key: 'b', label: 'b', familyDex: 4, items: [it_('pm4'), it_('pm5')] },
];
const statuses = { pm1: 1, pm2: 2, pm4: 3 };

describe('stats', () => {
  it('counts seen (1-3) and captured (2-3)', () => {
    const s = computeStats(groups.flatMap((g) => g.items), statuses);
    expect(s).toMatchObject({ total: 4, seen: 3, captured: 2, seenPct: 75, capturedPct: 50, byStatus: [1, 1, 1, 1] });
    expect(computeStats([], {}).seenPct).toBe(0);
  });
  it('filters by status and drops empty groups', () => {
    expect(applyStatusFilter(groups, statuses, { status: [0] }).map((g) => g.items.map((i) => i.pid))).toEqual([['pm5']]);
    expect(applyStatusFilter(groups, statuses, { status: [] })).toBe(groups);
  });
});
