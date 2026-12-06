import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { parseFiltersLenient, serializeFilters, type Filters } from '@shiny/shared';

/**
 * Filters live in the URL query string (the source of truth), so every view is shareable and the
 * back button works. The same canonical serialization is used for API calls and saved presets.
 */
const EVENT = 'shiny:urlchange';

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener(EVENT, cb);
  };
}

const getSearch = () => window.location.search;

export function writeFilters(f: Filters, mode: 'push' | 'replace' = 'replace') {
  const qs = serializeFilters(f).toString();
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  if (url === `${window.location.pathname}${window.location.search}${window.location.hash}`) return;
  if (mode === 'push') window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
  window.dispatchEvent(new Event(EVENT));
}

export function useFilters(): [Filters, (next: Filters | ((f: Filters) => Filters), mode?: 'push' | 'replace') => void] {
  const search = useSyncExternalStore(subscribe, getSearch, () => '');
  const filters = useMemo(() => parseFiltersLenient(search), [search]);
  const setFilters = useCallback(
    (next: Filters | ((f: Filters) => Filters), mode: 'push' | 'replace' = 'replace') => {
      const current = parseFiltersLenient(window.location.search);
      writeFilters(typeof next === 'function' ? next(current) : next, mode);
    },
    [],
  );
  return [filters, setFilters];
}
