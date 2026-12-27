import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CHECKLISTS, toStatus, type Checklist, type StatusItem } from '@shiny/shared';

/** { pid: status } for each checklist */
export type Checklists = Record<Checklist, Record<string, number>>;

/** Anonymous collection in localStorage. Imported into an account on sign-up. */
interface LocalStatusState {
  checklists: Checklists;
  /** set once the local collection was imported into an account, so we stop offering it */
  importedAt: string | null;
  setStatus: (checklist: Checklist, pid: string, status: number) => void;
  markImported: () => void;
}

export function withStatus(all: Checklists, checklist: Checklist, pid: string, status: number): Checklists {
  const next = { ...all[checklist] };
  if (status > 0) next[pid] = status;
  else delete next[pid];
  return { ...all, [checklist]: next };
}

export const useLocalStatus = create<LocalStatusState>()(
  persist(
    (set) => ({
      checklists: { normal: {}, xxs: {}, xxl: {} },
      importedAt: null,
      setStatus: (checklist, pid, status) =>
        set((s) => ({ checklists: withStatus(s.checklists, checklist, pid, status), importedAt: null })),
      markImported: () => set({ importedAt: new Date().toISOString() }),
    }),
    {
      name: 'shiny.status',
      version: 3,
      // v1 and v2 had a single list in `statuses`, now the normal one; v1 also had status 1 ("met"), now none
      migrate: (persisted) => {
        const { statuses = {}, importedAt = null } = (persisted ?? {}) as {
          statuses?: Record<string, number>;
          importedAt?: string | null;
        };
        const normal = Object.fromEntries(Object.entries(statuses).filter(([, v]) => toStatus(v) > 0));
        return { checklists: { normal, xxs: {}, xxl: {} }, importedAt } as unknown as LocalStatusState;
      },
    },
  ),
);

/** Everything saved in this browser, across all checklists, ready to send to the API. */
export function localItems(all: Checklists): StatusItem[] {
  return CHECKLISTS.flatMap((checklist) =>
    Object.entries(all[checklist])
      .filter(([, status]) => status > 0)
      .map(([pid, status]) => ({ checklist, pid, status })),
  );
}
