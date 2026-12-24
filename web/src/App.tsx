import { useEffect, useMemo, useState } from 'react';
import { countActiveFilters } from '@shiny/shared';
import { useShinies } from './hooks/useShinies';
import { useStatuses } from './hooks/useStatuses';
import { useT } from './i18n';
import { applyStatusFilter, computeStats } from './lib/stats';
import { useSettings } from './state/settings';
import { useFilters } from './state/urlFilters';
import { AccountButton } from './components/AccountButton';
import { FilterPanel } from './components/FilterPanel';
import { ImportBanner } from './components/ImportBanner';
import { Presets } from './components/Presets';
import { SettingsDialog } from './components/SettingsDialog';
import { ShareDialog } from './components/ShareDialog';
import { Grid } from './components/Grid';
import { Header } from './components/Header';
import { Toast } from './components/Toast';

function useTheme() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);
}

export function App() {
  useTheme();
  const t = useT();
  const [filters, setFilters] = useFilters();
  const [showFilters, setShowFilters] = useState(() => window.innerWidth > 960);
  const [dialog, setDialog] = useState<'settings' | 'share' | null>(null);
  const shinies = useShinies(filters);
  const { statuses, setStatus, signedIn, state, retry } = useStatuses();
  const ready = state === 'ready';

  const groups = shinies.data?.groups;
  const allItems = useMemo(() => groups?.flatMap((g) => g.items) ?? [], [groups]);
  // header stats describe the filtered view, before the status filter (so "missing only" still shows progress)
  const stats = useMemo(
    () => (groups && ready ? computeStats(allItems, statuses) : null),
    [groups, ready, allItems, statuses],
  );
  const visibleGroups = useMemo(() => applyStatusFilter(groups ?? [], statuses, filters), [groups, statuses, filters]);
  const visibleItems = useMemo(() => visibleGroups.flatMap((g) => g.items), [visibleGroups]);

  useEffect(() => {
    document.title = stats ? `${t('app.title')} · ${stats.caught}/${stats.total}` : t('app.title');
  }, [stats, t]);

  return (
    <>
      <a className="skip-link" href="#grid">
        {t('app.skip')}
      </a>
      <Header
        stats={stats}
        actions={
          <>
          <button
            type="button"
            className="btn"
            aria-expanded={showFilters}
            aria-controls="filters"
            onClick={() => setShowFilters((v) => !v)}
          >
            {t('filters.title')}
            {countActiveFilters(filters) > 0 && (
              <span className="badge" aria-label={t('filters.active', { n: countActiveFilters(filters) })}>
                {countActiveFilters(filters)}
              </span>
            )}
          </button>
          <button type="button" className="btn" onClick={() => setDialog('share')}>
            {t('share.title')}
          </button>
          <button type="button" className="btn" onClick={() => setDialog('settings')}>
            {t('settings.title')}
          </button>
          <AccountButton />
          </>
        }
      />
      <main className="layout">
        {showFilters && (
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            facets={shinies.data?.facets}
            statusCounts={stats?.byStatus ?? { 0: 0, 2: 0, 3: 0 }}
            presets={<Presets filters={filters} onApply={(f) => setFilters(f, 'push')} />}
          />
        )}
        <section className="content" aria-busy={shinies.isFetching}>
          {signedIn && <ImportBanner />}
          {shinies.isError && (
            <div className="notice error" role="alert">
              {t('app.error')}{' '}
              <button type="button" onClick={() => shinies.refetch()}>
                {t('app.retry')}
              </button>
            </div>
          )}
          {state === 'error' && (
            <div className="notice error" role="alert">
              {t('sync.loadError')}{' '}
              <button type="button" onClick={() => void retry()}>
                {t('app.retry')}
              </button>
            </div>
          )}
          {shinies.isLoading && <p className="notice">{t('app.loading')}</p>}
          {groups && ready && !visibleGroups.length && <p className="notice">{t('app.empty')}</p>}
          {groups && (
            <Grid
              groups={visibleGroups}
              sort={filters.sort}
              statuses={statuses}
              disabled={!ready}
              onChange={setStatus}
            />
          )}
        </section>
      </main>
      <SettingsDialog open={dialog === 'settings'} onClose={() => setDialog(null)} />
      <ShareDialog open={dialog === 'share'} onClose={() => setDialog(null)} items={visibleItems} statuses={statuses} />
      <Toast />
    </>
  );
}
