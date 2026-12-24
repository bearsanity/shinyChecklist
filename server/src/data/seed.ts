import { genOfDex } from '@shiny/shared';
import type pg from 'pg';
import { readNameCsv, readPmCsv } from './csv';
import { prepareRows } from './rows';
import { speciesFlags, type SpeciesFlagsCache } from './speciesFlags';
import { formTypes, type TypesCache } from './types';

export interface SeedReport {
  species: number;
  shinies: number;
  dropped: string[];
  tombstones: string[];
  retired: string[];
  future: string[];
  unplaced: Array<{ pid: string; reasons: string[] }>;
  duplicates: string[];
}

const CHUNK = 500;

async function bulkUpsert(
  client: pg.ClientBase,
  rows: unknown[][],
  build: (tuples: string) => string,
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const values: unknown[] = [];
    const tuples = chunk.map((r) => {
      const base = values.length;
      values.push(...r);
      return `(${r.map((_, j) => `$${base + j + 1}`).join(',')})`;
    });
    await client.query(build(tuples.join(',')), values);
  }
}

/**
 * Idempotent seed: upserts species (name.csv + cached types and flags) and shinies (pm.csv + classify()).
 * Shiny ids are stable across reseeds (upsert on pid), so user statuses survive.
 * Rows that disappear from the CSV are retired as tombstones rather than deleted.
 */
export async function seed(
  client: pg.ClientBase,
  types: TypesCache,
  flags: SpeciesFlagsCache,
  opts: { log?: (s: string) => void } = {},
): Promise<SeedReport> {
  const log = opts.log ?? (() => {});
  const names = readNameCsv();
  const { shinies, dropped, duplicates } = prepareRows(readPmCsv());
  const today = new Date().toISOString().slice(0, 10);

  // family of a species = family of its first CSV row
  const familyOf = new Map<number, number>();
  for (const s of shinies) if (!familyOf.has(s.c.dex)) familyOf.set(s.c.dex, s.familyDex);

  // species -----------------------------------------------------------------------------------
  const speciesRows = names.map((n) => {
    const t = types.species[String(n.dex)] ?? [];
    const f = speciesFlags(flags, n.dex);
    return [
      n.dex, familyOf.get(n.dex) ?? null, genOfDex(n.dex), n.en || `#${n.dex}`,
      n.ko, n.zh, n.fr, n.de, n.es, n.it, n.ja, t[0] ?? null, t[1] ?? null,
      f.legendary, f.mythical, f.ultraBeast,
    ];
  });
  await bulkUpsert(
    client,
    speciesRows,
    (tuples) => `INSERT INTO species (dex, family_dex, gen, name_en, name_ko, name_zh, name_fr, name_de, name_es, name_it, name_ja, type1, type2,
        is_legendary, is_mythical, is_ultra_beast)
      VALUES ${tuples}
      ON CONFLICT (dex) DO UPDATE SET
        family_dex = EXCLUDED.family_dex, gen = EXCLUDED.gen, name_en = EXCLUDED.name_en, name_ko = EXCLUDED.name_ko,
        name_zh = EXCLUDED.name_zh, name_fr = EXCLUDED.name_fr, name_de = EXCLUDED.name_de, name_es = EXCLUDED.name_es,
        name_it = EXCLUDED.name_it, name_ja = EXCLUDED.name_ja, type1 = EXCLUDED.type1, type2 = EXCLUDED.type2,
        is_legendary = EXCLUDED.is_legendary, is_mythical = EXCLUDED.is_mythical, is_ultra_beast = EXCLUDED.is_ultra_beast`,
  );
  const knownDex = new Set(names.map((n) => n.dex));

  // shinies -----------------------------------------------------------------------------------
  const usable = shinies.filter((s) => {
    if (knownDex.has(s.c.dex)) return true;
    s.c.unplaced.push(`dex ${s.c.dex} missing from name.csv (row skipped)`);
    return false;
  });
  const cols = [
    'pid', 'dex', 'family_dex', 'grp', 'debut', 'debut_raw', 'sort_order', 'family_pos', 'csv_index',
    'suffix', 'style', 'src', 'tag', 'form', 'costume', 'gen', 'form_type1', 'form_type2',
    'is_costume', 'is_mega', 'is_primal', 'is_shadow', 'is_dynamax', 'is_gigantamax', 'region',
    'is_alternate_form', 'is_gender_variant', 'is_baby', 'unplaced_reasons', 'is_tombstone',
  ];
  const shinyRows = usable.map((s) => {
    const ft = formTypes(types, s.c.dex, s.c.form, s.c.region);
    return [
      s.pid, s.c.dex, s.familyDex, s.grp, s.debut, s.debutRaw, s.sortOrder, s.familyPos, s.csvIndex,
      s.suffix, s.style, s.src, s.tag, s.c.form, s.c.costume, s.c.gen, ft?.[0] ?? null, ft?.[1] ?? null,
      s.c.isCostume, s.c.isMega, s.c.isPrimal, s.c.isShadow, s.c.isDynamax, s.c.isGigantamax, s.c.region ?? 'none',
      s.c.isAlternateForm, s.c.isGenderVariant, s.c.isBaby, s.c.unplaced, s.isTombstone,
    ];
  });
  const updates = cols
    .filter((c) => c !== 'pid')
    .map((c) => `${c} = EXCLUDED.${c}`)
    .join(', ');
  await bulkUpsert(
    client,
    shinyRows,
    (tuples) => `INSERT INTO shinies (${cols.join(', ')}) VALUES ${tuples}
      ON CONFLICT (pid) DO UPDATE SET ${updates}, updated_at = now()`,
  );

  // rows no longer in the CSV (or now blank-debut): retire as tombstones, keep user statuses
  const retired = await client.query<{ pid: string }>(
    `UPDATE shinies SET is_tombstone = true, updated_at = now()
     WHERE NOT (pid = ANY($1::text[])) AND NOT is_tombstone RETURNING pid`,
    [usable.map((s) => s.pid)],
  );

  const report: SeedReport = {
    species: speciesRows.length,
    shinies: usable.length,
    dropped: dropped.map((r) => r.pid),
    tombstones: usable.filter((s) => s.isTombstone).map((s) => s.pid),
    retired: retired.rows.map((r) => r.pid),
    future: usable.filter((s) => s.debut && s.debut > today).map((s) => s.pid),
    unplaced: shinies.filter((s) => s.c.unplaced.length).map((s) => ({ pid: s.pid, reasons: s.c.unplaced })),
    duplicates,
  };

  const list = (xs: string[]) => (xs.length ? ` → ${xs.join(', ')}` : '');
  log(`species upserted: ${report.species}`);
  log(`shinies upserted: ${report.shinies}`);
  log(`dropped (blank debut): ${report.dropped.length}`);
  log(`tombstones (invalid debut): ${report.tombstones.length}${list(report.tombstones)}`);
  log(`retired (no longer in CSV): ${report.retired.length}${list(report.retired)}`);
  log(`future debut (hidden by default): ${report.future.length}${list(report.future)}`);
  if (duplicates.length) log(`duplicate pids ignored: ${duplicates.join(', ')}`);
  if (report.unplaced.length) {
    log(`classify() could not place ${report.unplaced.length} pid(s):`);
    for (const u of report.unplaced) log(`  UNPLACED ${u.pid}: ${u.reasons.join('; ')}`);
  } else {
    log('classify(): every pid placed');
  }
  return report;
}
