import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FilterPreset } from '@shiny/shared';
import { api } from '../api';
import { useMe } from './useMe';

/** Presets for anonymous users live in localStorage; signed-in users store them via /api/me/filters. */
const useLocalPresets = create<{ presets: FilterPreset[]; set: (p: FilterPreset[]) => void }>()(
  persist((set) => ({ presets: [], set: (presets) => set({ presets }) }), { name: 'shiny.presets', version: 1 }),
);

const KEY = ['me', 'presets'] as const;

export function usePresets() {
  const qc = useQueryClient();
  const signedIn = !!useMe().data?.user;
  const local = useLocalPresets();
  const remote = useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.presets()).presets,
    enabled: signedIn,
  });
  const save = useMutation({
    mutationFn: (presets: FilterPreset[]) => api.putPresets(presets),
    onMutate: async (presets) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<FilterPreset[]>(KEY);
      qc.setQueryData(KEY, presets);
      return { prev };
    },
    onError: (_e, _p, ctx) => qc.setQueryData(KEY, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  const presets = signedIn ? (remote.data ?? []) : local.presets;
  const write = (next: FilterPreset[]) => (signedIn ? save.mutate(next) : local.set(next));

  return {
    presets,
    signedIn,
    upsert: (name: string, query: string) =>
      write([...presets.filter((p) => p.name.toLowerCase() !== name.toLowerCase()), { name, query }]),
    remove: (name: string) => write(presets.filter((p) => p.name !== name)),
  };
}
