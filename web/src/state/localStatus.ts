import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Anonymous collection: { pid: status } in localStorage. Imported into an account on sign-up. */
interface LocalStatusState {
  statuses: Record<string, number>;
  /** set once the local collection was imported into an account, so we stop offering it */
  importedAt: string | null;
  setStatus: (pid: string, status: number) => void;
  markImported: () => void;
}

export const useLocalStatus = create<LocalStatusState>()(
  persist(
    (set) => ({
      statuses: {},
      importedAt: null,
      setStatus: (pid, status) =>
        set((s) => {
          const next = { ...s.statuses };
          if (status > 0) next[pid] = status;
          else delete next[pid];
          return { statuses: next, importedAt: null };
        }),
      markImported: () => set({ importedAt: new Date().toISOString() }),
    }),
    { name: 'shiny.status', version: 1 },
  ),
);

export function countLocal(statuses: Record<string, number>): number {
  return Object.values(statuses).filter((v) => v > 0).length;
}
