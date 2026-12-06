import type { Filters, ShinyGroup, ShinyItem } from '@shiny/shared';

export interface ViewStats {
  total: number;
  /** count per status 0..3 */
  byStatus: [number, number, number, number];
  seen: number;
  captured: number;
  seenPct: number;
  capturedPct: number;
}

/** Seen = met/own/extra, captured = own/extra (same definitions as the original app). */
export function computeStats(items: ShinyItem[], statuses: Record<string, number>): ViewStats {
  const byStatus: [number, number, number, number] = [0, 0, 0, 0];
  for (const it of items) byStatus[statuses[it.pid] ?? 0]++;
  const total = items.length;
  const seen = byStatus[1] + byStatus[2] + byStatus[3];
  const captured = byStatus[2] + byStatus[3];
  const pct = (n: number) => (total ? (100 * n) / total : 0);
  return { total, byStatus, seen, captured, seenPct: pct(seen), capturedPct: pct(captured) };
}

/** Status filtering happens client-side, so anonymous (localStorage) and synced users behave the same. */
export function applyStatusFilter(
  groups: ShinyGroup[],
  statuses: Record<string, number>,
  filters: Pick<Filters, 'status'>,
): ShinyGroup[] {
  if (!filters.status.length || filters.status.length >= 4) return groups;
  const keep = new Set(filters.status);
  return groups
    .map((g) => ({ ...g, items: g.items.filter((it) => keep.has(statuses[it.pid] ?? 0)) }))
    .filter((g) => g.items.length);
}
