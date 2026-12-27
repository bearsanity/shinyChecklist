import { Badge, Box, Flex, HStack, SkipNavLink, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { countActiveFilters } from '@shiny/shared';
import { useShinies } from './hooks/useShinies';
import { useStatuses } from './hooks/useStatuses';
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
  const [filters, setFilters] = useFilters();
  const [showFilters, setShowFilters] = useState(() => window.innerWidth > 960);
  const [dialog, setDialog] = useState<'settings' | 'share' | null>(null);
  const checklist = useSettings((s) => s.checklist);
  const activeFilters = countActiveFilters(filters);
  const shinies = useShinies(filters);
  const { statuses, setStatus, signedIn, state, retry } = useStatuses(checklist);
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
    document.title = stats ? `Shiny Checklist · ${stats.caught}/${stats.total}` : 'Shiny Checklist';
  }, [stats]);

  return (
    <>
      <SkipNavLink id="grid">Skip to the grid</SkipNavLink>
      <Header
        stats={stats}
        actions={
          <>
            <HeaderButton
              aria-expanded={showFilters}
              aria-controls="filters"
              onClick={() => setShowFilters((v) => !v)}
            >
              Filters
              {activeFilters > 0 && (
                <Badge bg="gold" color="black" borderRadius="full" aria-label={`${activeFilters} active`}>
                  {activeFilters}
                </Badge>
              )}
            </HeaderButton>
            <HeaderButton onClick={() => setDialog('share')}>Share</HeaderButton>
            <HeaderButton onClick={() => setDialog('settings')}>Settings</HeaderButton>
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
        {/* Filter panel */}
        {showFilters && (
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            facets={shinies.data?.facets}
            statusCounts={stats?.byStatus ?? { 0: 0, 2: 0, 3: 0 }}
            presets={<Presets filters={filters} onApply={(f) => setFilters(f, 'push')} />}
          />
        )}
        {/* Notices and grid */}
        <Box as="section" flex="1" minW="0" aria-busy={shinies.isFetching}>
          {signedIn && <ImportBanner />}
          {shinies.isError && <ErrorNotice message="Could not load the list." onRetry={() => void shinies.refetch()} />}
          {state === 'error' && <ErrorNotice message="Could not load your collection, so editing is off." onRetry={() => void retry()} />}
          {shinies.isLoading && (
            <HStack p="3" color="fg.muted">
              <Spinner size="sm" /> Loading shinies…
            </HStack>
          )}
          {groups && ready && !visibleGroups.length && (
            <Text p="3" color="fg.muted">
              No shinies match these filters.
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
      {/* Dialogs and messages */}
      <SettingsDialog open={dialog === 'settings'} onClose={() => setDialog(null)} />
      <ShareDialog open={dialog === 'share'} onClose={() => setDialog(null)} items={visibleItems} statuses={statuses} checklist={checklist} />
      <Toast />
    </>
  );
}
