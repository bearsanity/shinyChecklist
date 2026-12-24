import { STATUSES, toStatus, type Filters, type ShinyGroup, type ShinyItem, type Status } from '@shiny/shared';

export interface ViewStats {
  total: number;
  byStatus: Record<Status, number>;
  /** caught or lucky */
  caught: number;
  lucky: number;
  caughtPct: number;
  luckyPct: number;
}

/** A lucky Pokémon is also caught, so caught includes lucky. */
export function computeStats(items: ShinyItem[], statuses: Record<string, number>): ViewStats {
  const byStatus: Record<Status, number> = { 0: 0, 2: 0, 3: 0 };
  for (const it of items) byStatus[toStatus(statuses[it.pid])]++;
  const total = items.length;
  const lucky = byStatus[3];
  const caught = byStatus[2] + lucky;
  const pct = (n: number) => (total ? (100 * n) / total : 0);
  return { total, byStatus, caught, lucky, caughtPct: pct(caught), luckyPct: pct(lucky) };
}

/** Status filtering happens client-side, so anonymous (localStorage) and synced users behave the same. */
export function applyStatusFilter(
  groups: ShinyGroup[],
  statuses: Record<string, number>,
  filters: Pick<Filters, 'status'>,
): ShinyGroup[] {
  if (!filters.status.length || filters.status.length >= STATUSES.length) return groups;
  const keep = new Set<number>(filters.status);
  return groups
    .map((g) => ({ ...g, items: g.items.filter((it) => keep.has(toStatus(statuses[it.pid]))) }))
    .filter((g) => g.items.length);
}
