import { classify, type Classification } from '../domain/classify';
import type { PmCsvRow } from './csv';

export type DebutKind = 'valid' | 'blank' | 'invalid';

export interface PreparedShiny {
  pid: string;
  familyDex: number;
  grp: string;
  debut: string | null;
  debutRaw: string;
  debutKind: DebutKind;
  isTombstone: boolean;
  sortOrder: number;
  /** position of the row within its family in CSV order (the original app's status index) */
  familyPos: number;
  csvIndex: number;
  suffix: string | null;
  style: string | null;
  src: string | null;
  tag: string;
  c: Classification;
}

export function parseDebut(raw: string): { kind: DebutKind; date: string | null } {
  const s = (raw ?? '').trim();
  if (!s) return { kind: 'blank', date: null };
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (!m) return { kind: 'invalid', date: null };
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return { kind: 'invalid', date: null };
  return { kind: 'valid', date: iso };
}

const nullIfBlank = (s: string | undefined) => {
  const t = (s ?? '').trim();
  return t ? t : null;
};

/**
 * Turn CSV rows into DB-ready rows.
 * - blank debut → dropped (returned in `dropped`)
 * - invalid but nonblank debut → kept as a hidden tombstone
 * - future debut → kept; hidden at query time until the date passes
 * familyPos counts every nonblank row of the family (tombstones included), mirroring the
 * original app's `_pidx`, so old share/status strings stay addressable.
 */
export function prepareRows(rows: PmCsvRow[]): {
  shinies: PreparedShiny[];
  dropped: PmCsvRow[];
  duplicates: string[];
} {
  const shinies: PreparedShiny[] = [];
  const dropped: PmCsvRow[] = [];
  const duplicates: string[] = [];
  const seen = new Set<string>();
  const famCounter = new Map<number, number>();

  rows.forEach((row, csvIndex) => {
    const pid = (row.pid ?? '').trim();
    if (!pid) return;
    const debut = parseDebut(row.debut);
    if (debut.kind === 'blank') {
      dropped.push(row);
      return;
    }
    if (seen.has(pid)) {
      duplicates.push(pid);
      return;
    }
    seen.add(pid);
    const familyDex = Number(row.family_dex);
    const pos = famCounter.get(familyDex) ?? 0;
    famCounter.set(familyDex, pos + 1);
    const order = Number((row.order ?? '').trim());
    shinies.push({
      pid,
      familyDex,
      grp: (row.group ?? '').trim(),
      debut: debut.date,
      debutRaw: (row.debut ?? '').trim(),
      debutKind: debut.kind,
      isTombstone: debut.kind === 'invalid',
      sortOrder: Number.isFinite(order) ? order : 0,
      familyPos: pos,
      csvIndex,
      suffix: nullIfBlank(row.suffix?.replace(/\|/g, '\n')),
      style: nullIfBlank(row.style),
      src: nullIfBlank(row.src),
      tag: (row.tag ?? '').trim(),
      c: classify(pid, row.tag),
    });
  });
  return { shinies, dropped, duplicates };
}
