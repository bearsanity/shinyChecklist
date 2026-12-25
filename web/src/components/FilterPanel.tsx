import { Badge, Box, Button, Field, Flex, Heading, Input, NativeSelect, Span, Stack, Text } from '@chakra-ui/react';
import { useEffect, useState, type ReactNode } from 'react';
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
import { Chip, Section, Segmented } from './controls';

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

const TRI_STATES: TriState[] = ['show', 'hide', 'only'];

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
  const label = t(`cat.${category}`);
  return (
    <Flex align="center" justify="space-between" gap="2">
      <Text fontSize="sm">
        {label}{' '}
        {count !== undefined && (
          <Span color="fg.muted">({count})</Span>
        )}
      </Text>
      <Segmented
        label={`${label}${count !== undefined ? ` (${count})` : ''}`}
        value={value}
        options={TRI_STATES.map((o) => ({ value: o, label: t(`filters.${o}`) }))}
        onChange={onChange}
      />
    </Flex>
  );
}

function Count({ children }: { children: ReactNode }) {
  return (
    <Span opacity={0.7} fontSize="0.85em">
      {children}
    </Span>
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

  const statusButtons: Array<{ label: string; status: readonly Status[] }> = [
    { label: t('filters.missing'), status: STATUS_PRESETS.missing },
    { label: t('filters.caught'), status: STATUS_PRESETS.caught },
    { label: t('filters.allStatus'), status: [] },
  ];

  return (
    <Box
      as="aside"
      id="filters"
      aria-label={t('filters.title')}
      flex="none"
      width={{ base: 'full', lg: '320px' }}
      position={{ base: 'static', lg: 'sticky' }}
      top="72px"
      maxH={{ lg: 'calc(100vh - 84px)' }}
      overflow="auto"
      p="3"
      bg="bg.panel"
      borderWidth="1px"
      borderRadius="panel"
    >
      <Flex align="center" justify="space-between" gap="2" mb="2">
        <Heading as="h2" size="md">
          {t('filters.title')}{' '}
          {active > 0 && (
            <Badge bg="gold" color="black" borderRadius="full">
              {active}
            </Badge>
          )}
        </Heading>
        <Button
          size="xs"
          variant="outline"
          onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort }, 'push')}
          disabled={!active}
        >
          {t('filters.reset')}
        </Button>
      </Flex>

      <Stack gap="2" paddingBottom='2' paddingTop='2'>
        <Input
          type="search"
          size="sm"
          aria-label={t('filters.search')}
          placeholder={t('filters.search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        {/* <Field.Root orientation="horizontal">
          <Field.Label flex="none">{t('filters.sort')}</Field.Label>
          <NativeSelect.Root size="sm">
            <NativeSelect.Field
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as Sort }), 'push')}
            >
              <option value="family">{t('sort.family')}</option>
              <option value="dex">{t('sort.dex')}</option>
              <option value="debut">{t('sort.debut')}</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root> */}
      </Stack>

      <Section title={t('filters.status')}>
        <Flex wrap="wrap" gap="1">
          {STATUSES.map((s) => (
            <Chip
              key={s}
              checked={statusChecked(s)}
              onChange={() => {
                const base = statusAll ? [...STATUSES] : filters.status;
                const next = toggle<number>(base, s);
                setFilters((f) => ({ ...f, status: next.length === STATUSES.length ? [] : next }), 'push');
              }}
            >
              <span aria-hidden="true">{STATUS_SYMBOLS[s]}</span> {t(`status.${s}`)} <Count>{statusCounts[s]}</Count>
            </Chip>
          ))}
        </Flex>
        <Flex wrap="wrap" gap="1.5">
          {statusButtons.map((b) => {
            const pressed = b.status.length ? sameSet(filters.status, b.status) : statusAll;
            return (
              <Button
                key={b.label}
                size="xs"
                variant={pressed ? 'subtle' : 'outline'}
                aria-pressed={pressed}
                onClick={() => setFilters((f) => ({ ...f, status: [...b.status] }), 'push')}
              >
                {b.label}
              </Button>
            );
          })}
        </Flex>
      </Section>

      <Section title={t('filters.categories')}>
        <Text fontSize="xs" color="fg.muted">
          {t('filters.hint')}
        </Text>
        {MAIN_CATEGORIES.map((c) => (
          <TriStateRow key={c} category={c} value={triStateOf(filters, c)} count={facets?.cat[c]} onChange={(v) => setCat(c, v)} />
        ))}
      </Section>

      <Section title={t('filters.regions')}>
        {REGION_CATEGORIES.map((c) => (
          <TriStateRow key={c} category={c} value={triStateOf(filters, c)} count={facets?.cat[c]} onChange={(v) => setCat(c, v)} />
        ))}
      </Section>

      <Section title={t('filters.gen')}>
        <Flex wrap="wrap" gap="1">
          {GENS.map((g) => (
            <Chip
              key={g}
              checked={filters.gen.includes(g)}
              onChange={() => setFilters((f) => ({ ...f, gen: toggle(f.gen, g) }), 'push')}
            >
              {g} <Count>{facets?.gen[g] ?? ''}</Count>
            </Chip>
          ))}
        </Flex>
      </Section>

      <Section title={t('filters.type')}>
        <Flex wrap="wrap" gap="1">
          {TYPES.map((ty) => (
            <Chip
              key={ty}
              checked={filters.type.includes(ty)}
              onChange={() => setFilters((f) => ({ ...f, type: toggle(f.type, ty) }), 'push')}
            >
              {ty} <Count>{facets?.type[ty] ?? ''}</Count>
            </Chip>
          ))}
        </Flex>
      </Section>

      {presets}
    </Box>
  );
}
