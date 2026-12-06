import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { NAME_LANGS, type NameLang } from '@shiny/shared';
import { dataDir } from './paths';

/** One row of data/pm.csv, exactly as the original project publishes it. */
export interface PmCsvRow {
  family_dex: string;
  debut: string;
  pid: string;
  group: string;
  tag: string;
  order: string;
  suffix: string;
  style: string;
  src: string;
}

export type NameRow = { dex: number } & Record<NameLang, string>;

export function readPmCsv(file = path.join(dataDir(), 'pm.csv')): PmCsvRow[] {
  return parse(readFileSync(file, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    trim: false,
    bom: true,
  }) as PmCsvRow[];
}

export function readNameCsv(file = path.join(dataDir(), 'name.csv')): NameRow[] {
  const rows = parse(readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true, bom: true }) as Record<
    string,
    string
  >[];
  return rows.map((r) => {
    const out = { dex: Number(r.dex) } as NameRow;
    for (const l of NAME_LANGS) out[l] = (r[l] ?? '').trim();
    return out;
  });
}
