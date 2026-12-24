import { describe, expect, it } from 'vitest';
import type { ShinyItem } from '@shiny/shared';
import { csvCell, toCsv } from './csv';

const item: ShinyItem = {
  id: 1,
  pid: 'pm25.cHOLIDAY_2016',
  dex: 25,
  familyDex: 25,
  grp: 'Pikachu',
  debut: '2016-12-12',
  sortOrder: 0,
  suffix: 'Holiday\nHat',
  style: null,
  src: null,
  gen: 1,
  type1: 'electric',
  type2: null,
  region: null,
  flags: { legendary: false, mythical: false, ultrabeast: false, costume: true, mega: false, primal: false, shadow: false, dynamax: false, gigantamax: false, alternate: false, gender: false, baby: false },
  names: { en: 'Pikachu', ja: 'ピカチュウ' },
};

describe('csv export', () => {
  it('quotes and escapes cells', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(null)).toBe('');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
  });

  it('writes one row per shiny with status and English name', () => {
    const csv = toCsv([item], { 'pm25.cHOLIDAY_2016': 2 });
    const [header, row] = csv.trim().split('\r\n');
    expect(header.startsWith('pid,dex,name,suffix,debut')).toBe(true);
    expect(row).toBe('pm25.cHOLIDAY_2016,25,Pikachu,Holiday Hat,2016-12-12,1,electric,,,0,0,0,1,0,0,0,0,0,0,0,0,2,own');
  });
});
