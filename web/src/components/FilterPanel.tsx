import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  DEFAULT_FILTERS,
  GENS,
  STATUSES,
  STATUS_PRESETS,
  STATUS_SYMBOLS,
  TYPES,
  countActiveFilters,
  triStateOf,
  withCategory,
  type Category,
  type Facets,
  type Filters,
  type Sort,
  type Status,
  type TriState,
} from '@shiny/shared';
import { useT } from '../i18n';

const MAIN_CATEGORIES: Category[] = [
  'legendary', 'mythical', 'ultrabeast',
  'costume', 'alternate', 'mega', 'shadow', 'dynamax', 'gigantamax', 'gender', 'baby',
];
const REGION_CATEGORIES: Category[] = ['regional', 'alola', 'galarian', 'hisuian', 'paldean'];

interface Props {
  filters: Filters;
  setFilters: (f: Filters | ((f: Filters) => Filters), mode?: 'push' | 'replace') => void;
  facets: Facets | undefined;
  /** counts per status in the current view, before the status filter */
  statusCounts: Record<Status, number>;
  presets?: ReactNode;
}

function TriStateRow({
  category,
  value,
  count,
  onChange,
}: {
  category: Category;
  value: TriState;
  count: number | undefined;
  onChange: (v: TriState) => void;
}) {
  const t = useT();
  const name = useId();
  const label = t(`cat.${category}` as 'cat.costume');
  const options: TriState[] = ['show', 'hide', 'only'];
  return (
    <div className="tri" role="radiogroup" aria-label={`${label}${count !== undefined ? ` (${count})` : ''}`}>
      <span className="tri-name">
        {label} {count !== undefined && <span className="muted">({count})</span>}
      </span>
      <span className="seg">
        {options.map((o) => (
          <label key={o}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} />
            <span>{t(`filters.${o}` as 'filters.show')}</span>
          </label>
        ))}
      </span>
    </div>
  );
}

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function FilterPanel({ filters, setFilters, facets, statusCounts, presets }: Props) {
  const t = useT();
  const active = countActiveFilters(filters);

  // search box: local state, written to the URL after a short pause
  const [q, setQ] = useState(filters.q);
  useEffect(() => setQ(filters.q), [filters.q]);
  useEffect(() => {
    if (q === filters.q) return;
    const timer = setTimeout(() => setFilters((f) => ({ ...f, q })), 250);
    return () => clearTimeout(timer);
  }, [q, filters.q, setFilters]);

  const setCat = (c: Category, v: TriState) => setFilters((f) => withCategory(f, c, v), 'push');
  const statusAll = !filters.status.length || filters.status.length === STATUSES.length;
  const statusChecked = (s: number) => statusAll || filters.status.includes(s);
  const sameSet = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x) => b.includes(x));

  return (
    <aside className="panel" id="filters" aria-label={t('filters.title')}>
      <div className="panel-head">
        <h2>
          {t('filters.title')} {active > 0 && <span className="badge">{active}</span>}
        </h2>
        <button
          type="button"
          className="btn"
          onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort }, 'push')}
          disabled={!active}
        >
          {t('filters.reset')}
        </button>
      </div>

      <div className="stack">
        <label className="visually-hidden" htmlFor="filter-q">
          {t('filters.search')}
        </label>
        <input
          id="filter-q"
          type="search"
          placeholder={t('filters.search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        <label className="row">
          <span>{t('filters.sort')}</span>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as Sort }), 'push')}
          >
            <option value="family">{t('sort.family')}</option>
            <option value="dex">{t('sort.dex')}</option>
            <option value="debut">{t('sort.debut')}</option>
          </select>
        </label>
      </div>

      <fieldset>
        <legend>{t('filters.status')}</legend>
        <div className="chips">
          {STATUSES.map((s) => (
            <label className="chip" key={s}>
              <input
                type="checkbox"
                checked={statusChecked(s)}
                onChange={() => {
                  const base = statusAll ? [...STATUSES] : filters.status;
                  const next = toggle<number>(base, s);
                  setFilters((f) => ({ ...f, status: next.length === STATUSES.length ? [] : next }), 'push');
                }}
              />
              <span>
                <span aria-hidden="true">{STATUS_SYMBOLS[s]}</span> {t(`status.${s}`)} <span className="n">{statusCounts[s]}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <button
            type="button"
            className="btn"
            aria-pressed={sameSet(filters.status, STATUS_PRESETS.missing)}
            onClick={() => setFilters((f) => ({ ...f, status: [...STATUS_PRESETS.missing] }), 'push')}
          >
            {t('filters.missing')}
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={sameSet(filters.status, STATUS_PRESETS.caught)}
            onClick={() => setFilters((f) => ({ ...f, status: [...STATUS_PRESETS.caught] }), 'push')}
          >
            {t('filters.caught')}
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={statusAll}
            onClick={() => setFilters((f) => ({ ...f, status: [] }), 'push')}
          >
            {t('filters.allStatus')}
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('filters.categories')}</legend>
        <p className="hint">{t('filters.hint')}</p>
        {MAIN_CATEGORIES.map((c) => (
          <TriStateRow key={c} category={c} value={triStateOf(filters, c)} count={facets?.cat[c]} onChange={(v) => setCat(c, v)} />
        ))}
      </fieldset>

      <fieldset>
        <legend>{t('filters.regions')}</legend>
        {REGION_CATEGORIES.map((c) => (
          <TriStateRow key={c} category={c} value={triStateOf(filters, c)} count={facets?.cat[c]} onChange={(v) => setCat(c, v)} />
        ))}
      </fieldset>

      <fieldset>
        <legend>{t('filters.gen')}</legend>
        <div className="chips">
          {GENS.map((g) => (
            <label className="chip" key={g}>
              <input
                type="checkbox"
                checked={filters.gen.includes(g)}
                onChange={() => setFilters((f) => ({ ...f, gen: toggle(f.gen, g) }), 'push')}
              />
              <span>
                {g} <span className="n">{facets?.gen[g] ?? ''}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('filters.type')}</legend>
        <div className="chips">
          {TYPES.map((ty) => (
            <label className="chip" key={ty}>
              <input
                type="checkbox"
                checked={filters.type.includes(ty)}
                onChange={() => setFilters((f) => ({ ...f, type: toggle(f.type, ty) }), 'push')}
              />
              <span className={`type type-${ty}`}>
                {ty} <span className="n">{facets?.type[ty] ?? ''}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('filters.debut')}</legend>
        <div className="row">
          <label>
            {t('filters.from')}
            <input
              type="date"
              value={filters.from ?? ''}
              max={filters.to ?? undefined}
              onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value || null }))}
            />
          </label>
          <label>
            {t('filters.to')}
            <input
              type="date"
              value={filters.to ?? ''}
              min={filters.from ?? undefined}
              onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value || null }))}
            />
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={filters.future}
            onChange={(e) => setFilters((f) => ({ ...f, future: e.target.checked }), 'push')}
          />
          {t('filters.future')}
        </label>
      </fieldset>

      {presets}
    </aside>
  );
}
