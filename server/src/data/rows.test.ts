import { describe, expect, it } from 'vitest';
import { parseDebut, prepareRows } from './rows';
import type { PmCsvRow } from './csv';

const row = (pid: string, debut: string, family = '1'): PmCsvRow => ({
  family_dex: family, debut, pid, group: 'G', tag: '', order: '', suffix: '', style: '', src: '',
});

describe('parseDebut', () => {
  it('classifies blank, valid and invalid', () => {
    expect(parseDebut('')).toEqual({ kind: 'blank', date: null });
    expect(parseDebut(' 2018-03-25 ')).toEqual({ kind: 'valid', date: '2018-03-25' });
    expect(parseDebut('2018/3/5')).toEqual({ kind: 'valid', date: '2018-03-05' });
    expect(parseDebut('2018-02-30').kind).toBe('invalid');
    expect(parseDebut('soon').kind).toBe('invalid');
  });
});

describe('prepareRows', () => {
  it('drops blank debuts, tombstones invalid ones and numbers family positions', () => {
    const { shinies, dropped } = prepareRows([
      row('pm1', '2018-03-25'),
      row('pm2', ''),
      row('pm3', 'TBD'),
      row('pm3.fMEGA', '2099-01-01'),
      row('pm4', '2018-03-25', '4'),
    ]);
    expect(dropped.map((r) => r.pid)).toEqual(['pm2']);
    expect(shinies.map((s) => [s.pid, s.familyPos, s.isTombstone])).toEqual([
      ['pm1', 0, false],
      ['pm3', 1, true],
      ['pm3.fMEGA', 2, false],
      ['pm4', 0, false],
    ]);
  });

  it('turns | in suffix into newlines', () => {
    const r = { ...row('pm1', '2018-03-25'), suffix: 'a|b' };
    expect(prepareRows([r]).shinies[0].suffix).toBe('a\nb');
  });
});
