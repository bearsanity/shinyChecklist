import { useQuery } from '@tanstack/react-query';
import { api } from '../api';

export const ME_KEY = ['me'] as const;

export function useMe() {
  return useQuery({ queryKey: ME_KEY, queryFn: api.me, staleTime: 5 * 60_000, retry: 1 });
}
