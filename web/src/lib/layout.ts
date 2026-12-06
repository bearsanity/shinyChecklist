import type { ShinyGroup, ShinyItem } from '@shiny/shared';

export interface LayoutMetrics {
  /** available width in px */
  width: number;
  /** tile edge in px */
  tile: number;
  /** gap between tiles inside a group */
  gap: number;
  /** padding inside a group box (each side) */
  pad: number;
  /** gap between group boxes on a row */
  groupGap: number;
}

export interface Segment {
  key: string;
  groupKey: string;
  label: string;
  items: ShinyItem[];
  /** true when this is not the first chunk of a group that was split across rows */
  continued: boolean;
}

export type Row =
  | { kind: 'header'; key: string; label: string; count: number }
  | { kind: 'tiles'; key: string; segments: Segment[] };

/**
 * Packs groups into fixed-height rows for the virtualized grid. Groups flow left to right like the
 * original app's family boxes; a group only splits when it is wider than a whole row. With
 * `headers`, every group starts with its own header row (used for generation / year sections).
 * Pure function: no DOM access.
 */
export function packRows(groups: ShinyGroup[], m: LayoutMetrics, headers = false): Row[] {
  const rows: Row[] = [];
  const segWidth = (n: number) => n * m.tile + (n - 1) * m.gap + 2 * m.pad;
  const fitTiles = (space: number) => Math.max(0, Math.floor((space - 2 * m.pad + m.gap) / (m.tile + m.gap)));
  const rowCapacity = Math.max(1, fitTiles(m.width));

  let current: Segment[] = [];
  let used = 0;
  const flush = () => {
    if (current.length) rows.push({ kind: 'tiles', key: current[0].key, segments: current });
    current = [];
    used = 0;
  };

  for (const g of groups) {
    if (!g.items.length) continue;
    if (headers) {
      flush();
      rows.push({ kind: 'header', key: `h:${g.key}`, label: g.label, count: g.items.length });
    }
    let rest = g.items;
    let part = 0;
    while (rest.length) {
      const space = m.width - used - (current.length ? m.groupGap : 0);
      const fits = fitTiles(space);
      let take: number;
      if (fits >= rest.length) take = rest.length;
      else if (current.length === 0) take = Math.min(rowCapacity, rest.length);
      else {
        flush();
        continue;
      }
      const seg: Segment = {
        key: `${g.key}:${part}`,
        groupKey: g.key,
        label: g.label,
        items: rest.slice(0, take),
        continued: part > 0,
      };
      used += (current.length ? m.groupGap : 0) + segWidth(take);
      current.push(seg);
      rest = rest.slice(take);
      part++;
      if (rest.length) flush();
    }
  }
  flush();
  return rows;
}
