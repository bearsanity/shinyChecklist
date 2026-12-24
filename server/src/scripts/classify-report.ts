/**
 * Prints a Markdown report of how every row of data/pm.csv is classified, and lists any pid that
 * classify() could not place. Usage: npm run classify:report [> docs/CLASSIFICATION.md]
 */
import { readPmCsv } from '../data/csv';
import { prepareRows } from '../data/rows';
import { readSpeciesFlags, speciesFlags } from '../data/speciesFlags';
import { BASE_FORM_TOKENS, isEventToken } from '../domain/classify';

const { shinies, dropped } = prepareRows(readPmCsv());
const speciesCache = readSpeciesFlags();
const today = new Date().toISOString().slice(0, 10);

const count = (pred: (s: (typeof shinies)[number]) => boolean) => shinies.filter(pred).length;
const out: string[] = [];
out.push('# Classification report', '');
out.push(`Generated from \`data/pm.csv\` by \`npm run classify:report\`.`, '');
out.push(`- CSV rows: ${shinies.length + dropped.length}`);
out.push(`- Dropped (blank debut): ${dropped.length}`);
out.push(`- Tombstones (invalid, nonblank debut): ${count((s) => s.isTombstone)}`);
out.push(`- Future debut (hidden by default, as of ${today}): ${count((s) => !!s.debut && s.debut > today)}`);
out.push(`- Stored rows: ${shinies.length}`, '');

out.push('## Rows per flag', '', '| flag | rows |', '|---|---:|');
const flags: Array<[string, (s: (typeof shinies)[number]) => boolean]> = [
  ['is_costume', (s) => s.c.isCostume],
  ['is_mega', (s) => s.c.isMega],
  ['is_primal (part of the Mega filter)', (s) => s.c.isPrimal],
  ['is_shadow', (s) => s.c.isShadow],
  ['is_dynamax', (s) => s.c.isDynamax],
  ['is_gigantamax', (s) => s.c.isGigantamax],
  ['region = alola', (s) => s.c.region === 'alola'],
  ['region = galarian', (s) => s.c.region === 'galarian'],
  ['region = hisuian', (s) => s.c.region === 'hisuian'],
  ['region = paldean', (s) => s.c.region === 'paldean'],
  ['is_alternate_form', (s) => s.c.isAlternateForm],
  ['is_gender_variant', (s) => s.c.isGenderVariant],
  ['is_baby', (s) => s.c.isBaby],
  ['species is_legendary', (s) => speciesFlags(speciesCache, s.c.dex).legendary],
  ['species is_mythical', (s) => speciesFlags(speciesCache, s.c.dex).mythical],
  ['species is_ultra_beast', (s) => speciesFlags(speciesCache, s.c.dex).ultraBeast],
  ['(no form flag: plain / base form)', (s) =>
    !s.c.isCostume && !s.c.isMega && !s.c.isPrimal && !s.c.isShadow && !s.c.isDynamax && !s.c.isGigantamax &&
    !s.c.region && !s.c.isAlternateForm && !s.c.isGenderVariant && !s.c.isBaby],
];
for (const [name, pred] of flags) out.push(`| ${name} | ${count(pred)} |`);
out.push('');

// per-token table
const tokens = new Map<string, { rows: number; dex: Set<number>; label: string }>();
for (const s of shinies) {
  const key = s.c.form ? `.f${s.c.form}` : s.c.costume ? '.c* (costume segment only)' : s.pid.includes('.g2') ? '.g2 only' : '(none)';
  if (!s.c.form && key === '(none)') continue;
  const t = tokens.get(key) ?? { rows: 0, dex: new Set(), label: '' };
  t.rows++;
  t.dex.add(s.c.dex);
  const labels: string[] = [];
  if (s.c.isMega) labels.push('mega');
  if (s.c.isPrimal) labels.push('primal');
  if (s.c.isGigantamax) labels.push('gigantamax');
  if (s.c.isDynamax) labels.push('dynamax');
  if (s.c.isShadow) labels.push('shadow');
  if (s.c.region) labels.push(`region:${s.c.region}`);
  if (s.c.form && BASE_FORM_TOKENS.has(s.c.form)) labels.push('base form (not alternate)');
  if (s.c.isAlternateForm) labels.push('alternate');
  if (s.c.isGenderVariant) labels.push('gender');
  if (s.c.isCostume) labels.push('costume');
  const l = labels.join(', ');
  if (!t.label.split(' / ').includes(l)) t.label = t.label ? `${t.label} / ${l}` : l;
  tokens.set(key, t);
}
out.push('## Per suffix token', '', '| token | rows | dex | classified as |', '|---|---:|---|---|');
for (const [k, t] of [...tokens].sort((a, b) => a[0].localeCompare(b[0]))) {
  const dex = [...t.dex].sort((a, b) => a - b);
  out.push(`| \`${k}\` | ${t.rows} | ${dex.length > 6 ? `${dex.slice(0, 6).join(', ')} … (${dex.length})` : dex.join(', ')} | ${t.label} |`);
}
out.push('');

const unplaced = shinies.filter((s) => s.c.unplaced.length);
out.push('## Could not classify', '');
if (!unplaced.length) out.push('None: every stored pid matched a rule.');
for (const s of unplaced) out.push(`- \`${s.pid}\`: ${s.c.unplaced.join('; ')}`);
out.push('');
const tagOnly = shinies.filter(
  (s) => s.c.form && s.c.isCostume && !s.c.costume && !s.c.isAlternateForm && !s.c.region && !isEventToken(s.c.form),
);
out.push('## Placed only by the CSV tag column (review)', '');
out.push('These `.f` tokens are not recognised as event outfits by pattern; they count as costumes only because the row is tagged `costume`.', '');
out.push(tagOnly.length ? tagOnly.map((s) => `\`${s.pid}\``).join(', ') : 'None', '');
out.push('## Dropped rows (blank debut)', '', dropped.map((r) => `\`${r.pid}\``).join(', ') || 'None', '');
console.log(out.join('\n'));
