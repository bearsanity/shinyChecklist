import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { serializeFilters, type Filters } from '@shiny/shared';
import { api } from '../api';

/**
 * Fetches the list for the current filters. Status is applied client-side, so it is left out of the
 * request (status clicks never refetch the grid).
 */
export function useShinies(filters: Filters) {
  const query = serializeFilters({ ...filters, status: [] }).toString();
  return useQuery({
    queryKey: ['shinies', query],
    queryFn: ({ signal }) => api.shinies(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
