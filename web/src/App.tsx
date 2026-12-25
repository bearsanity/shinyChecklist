import { Badge, Box, Flex, HStack, SkipNavLink, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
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
import { HeaderButton } from './components/HeaderButton';
import { ErrorNotice } from './components/Notice';
import { Toast } from './components/Toast';

function useTheme() {
  const theme = useSettings((s) => s.theme);
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    // Chakra's dark tokens apply under html.dark
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && system.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('light', !dark);
    };
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [theme]);
}

export function App() {
  useTheme();
  const t = useT();
  const [filters, setFilters] = useFilters();
  const [showFilters, setShowFilters] = useState(() => window.innerWidth > 960);
  const [dialog, setDialog] = useState<'settings' | 'share' | null>(null);
  const activeFilters = countActiveFilters(filters);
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
      <SkipNavLink id="grid">{t('app.skip')}</SkipNavLink>
      <Header
        stats={stats}
        actions={
          <>
            <HeaderButton
              aria-expanded={showFilters}
              aria-controls="filters"
              onClick={() => setShowFilters((v) => !v)}
            >
              {t('filters.title')}
              {activeFilters > 0 && (
                <Badge bg="gold" color="black" borderRadius="full" aria-label={t('filters.active', { n: activeFilters })}>
                  {activeFilters}
                </Badge>
              )}
            </HeaderButton>
            <HeaderButton onClick={() => setDialog('share')}>{t('share.title')}</HeaderButton>
            <HeaderButton onClick={() => setDialog('settings')}>{t('settings.title')}</HeaderButton>
            <AccountButton />
          </>
        }
      />
      <Flex
        as="main"
        direction={{ base: 'column', lg: 'row' }}
        align={{ base: 'stretch', lg: 'flex-start' }}
        gap="4"
        maxW="1600px"
        mx="auto"
        px={{ base: '2', lg: '4' }}
        pt={{ base: '2', lg: '3' }}
        pb="12"
      >
        {showFilters && (
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            facets={shinies.data?.facets}
            statusCounts={stats?.byStatus ?? { 0: 0, 2: 0, 3: 0 }}
            presets={<Presets filters={filters} onApply={(f) => setFilters(f, 'push')} />}
          />
        )}
        <Box as="section" flex="1" minW="0" aria-busy={shinies.isFetching}>
          {signedIn && <ImportBanner />}
          {shinies.isError && <ErrorNotice message={t('app.error')} onRetry={() => void shinies.refetch()} />}
          {state === 'error' && <ErrorNotice message={t('sync.loadError')} onRetry={() => void retry()} />}
          {shinies.isLoading && (
            <HStack p="3" color="fg.muted">
              <Spinner size="sm" /> {t('app.loading')}
            </HStack>
          )}
          {groups && ready && !visibleGroups.length && (
            <Text p="3" color="fg.muted">
              {t('app.empty')}
            </Text>
          )}
          {groups && (
            <Grid
              groups={visibleGroups}
              sort={filters.sort}
              statuses={statuses}
              disabled={!ready}
              onChange={setStatus}
            />
          )}
        </Box>
      </Flex>
      <SettingsDialog open={dialog === 'settings'} onClose={() => setDialog(null)} />
      <ShareDialog open={dialog === 'share'} onClose={() => setDialog(null)} items={visibleItems} statuses={statuses} />
      <Toast />
    </>
  );
}
