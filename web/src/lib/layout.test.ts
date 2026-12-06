import { describe, expect, it } from 'vitest';
import type { ShinyGroup, ShinyItem } from '@shiny/shared';
import { packRows, type Row } from './layout';

const item = (pid: string) => ({ pid }) as ShinyItem;
const group = (key: string, n: number): ShinyGroup => ({
  key,
  label: key,
  familyDex: null,
  items: Array.from({ length: n }, (_, i) => item(`${key}-${i}`)),
});
// 100px tiles, 0 gaps/padding: a row holds width/100 tiles
const m = (width: number) => ({ width, tile: 100, gap: 0, pad: 0, groupGap: 0 });
const shape = (rows: Row[]) =>
  rows.map((r) => (r.kind === 'header' ? `#${r.label}` : r.segments.map((s) => `${s.groupKey}${s.items.length}`).join(' ')));

describe('packRows', () => {
  it('flows several groups on one row and wraps whole groups', () => {
    expect(shape(packRows([group('a', 2), group('b', 2), group('c', 2)], m(500)))).toEqual(['a2 b2', 'c2']);
  });

  it('splits a group only when it is wider than a row', () => {
    expect(shape(packRows([group('a', 1), group('b', 7)], m(300)))).toEqual(['a1', 'b3', 'b3', 'b1']);
  });

  it('accounts for padding and gaps', () => {
    const rows = packRows([group('a', 2), group('b', 2)], { width: 430, tile: 100, gap: 10, pad: 5, groupGap: 10 });
    // a = 2*100+10+10 = 220, b needs 10+220 → 450 > 430 → wraps
    expect(shape(rows)).toEqual(['a2', 'b2']);
  });

  it('adds header rows per group when asked', () => {
    expect(shape(packRows([group('g1', 3), group('g2', 1)], m(200), true))).toEqual(['#g1', 'g12', 'g11', '#g2', 'g21']);
  });

  it('always places at least one tile per row, even when narrower than a tile', () => {
    expect(shape(packRows([group('a', 2)], m(50)))).toEqual(['a1', 'a1']);
  });

  it('marks continued segments', () => {
    const rows = packRows([group('a', 3)], m(200));
    const segs = rows.flatMap((r) => (r.kind === 'tiles' ? r.segments : []));
    expect(segs.map((s) => s.continued)).toEqual([false, true]);
  });
});
