import { useState, type FormEvent } from 'react';
import { parseFiltersLenient, serializeFilters, type Filters } from '@shiny/shared';
import { usePresets } from '../hooks/usePresets';
import { useT } from '../i18n';

/** Presets saved by older versions may not be in the current canonical form. */
const canonical = (query: string) => serializeFilters(parseFiltersLenient(query)).toString();

export function Presets({ filters, onApply }: { filters: Filters; onApply: (f: Filters) => void }) {
  const t = useT();
  const { presets, upsert, remove } = usePresets();
  const [name, setName] = useState('');
  const current = serializeFilters(filters).toString();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    upsert(n.slice(0, 60), current);
    setName('');
  };

  return (
    <fieldset>
      <legend>{t('presets.title')}</legend>
      {presets.length === 0 && <p className="hint">{t('presets.none')}</p>}
      {presets.map((p) => (
        <div className="preset" key={p.name}>
          <span className="preset-name" title={p.query || '—'}>
            {canonical(p.query) === current ? <strong>{p.name}</strong> : p.name}
          </span>
          <button type="button" className="btn" onClick={() => onApply(parseFiltersLenient(p.query))}>
            {t('presets.apply')}
          </button>
          <button
            type="button"
            className="btn"
            aria-label={`${t('presets.delete')} ${p.name}`}
            onClick={() => remove(p.name)}
          >
            ✕
          </button>
        </div>
      ))}
      <form className="row" onSubmit={submit} style={{ marginTop: 6 }}>
        <label className="visually-hidden" htmlFor="preset-name">
          {t('presets.name')}
        </label>
        <input
          id="preset-name"
          type="text"
          placeholder={t('presets.name')}
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: 1, width: 'auto' }}
        />
        <button type="submit" className="btn" disabled={!name.trim()}>
          {t('presets.save')}
        </button>
      </form>
    </fieldset>
  );
}
