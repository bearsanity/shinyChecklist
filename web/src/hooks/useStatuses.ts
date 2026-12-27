import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { api } from '../api';
import { showError } from '../components/Toast';
import { collectionState, StatusBatcher } from '../lib/statusSync';
import type { Checklist } from '@shiny/shared';
import { useLocalStatus, withStatus, type Checklists } from '../state/localStatus';
import { useMe } from './useMe';

const EMPTY: Record<string, number> = {};

export const STATUS_KEY = ['me', 'status'] as const;

/**
 * One interface for both modes: signed-in users read/write the server (optimistic, batched);
 * anonymous users read/write localStorage. All three checklists are loaded together, so switching is instant.
 */
export function useStatuses(checklist: Checklist) {
  const qc = useQueryClient();
  const me = useMe();
  const signedIn = !!me.data?.user;
  const localStatuses = useLocalStatus((s) => s.checklists[checklist]);

  const batcher = useRef<StatusBatcher | null>(null);
  if (!batcher.current) {
    batcher.current = new StatusBatcher(api.syncStatuses, () => {
      // roll back the optimistic update: drop it and lock the tiles until the server's version is loaded
      void qc.resetQueries({ queryKey: STATUS_KEY });
      showError('Could not save your change; reloaded from the server.');
    });
  }

  const remote = useQuery({
    queryKey: STATUS_KEY,
    queryFn: async (): Promise<Checklists> => {
      // send queued clicks first, so a reload can't return a version without them
      await batcher.current!.flush();
      const [normal, xxs, xxl] = await Promise.all([api.statuses('normal'), api.statuses('xxs'), api.statuses('xxl')]);
      return { normal: normal.statuses, xxs: xxs.statuses, xxl: xxl.statuses };
    },
    enabled: signedIn,
    staleTime: 60_000,
  });
  const state = collectionState({ isPending: me.isPending, signedIn }, remote);
  const ready = state === 'ready';

  useEffect(() => {
    const b = batcher.current!;
    const onHide = () => void b.flush();
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, []);

  const setStatus = useCallback(
    (pid: string, status: number) => {
      if (!ready) return;
      if (signedIn) {
        // don't let an in-flight refetch overwrite the optimistic value
        void qc.cancelQueries({ queryKey: STATUS_KEY });
        qc.setQueryData<Checklists>(STATUS_KEY, (old) => old && withStatus(old, checklist, pid, status));
        batcher.current!.queue(checklist, pid, status);
      } else {
        useLocalStatus.getState().setStatus(checklist, pid, status);
      }
    },
    [ready, signedIn, qc, checklist],
  );

  const statuses = signedIn ? (remote.data?.[checklist] ?? EMPTY) : localStatuses;
  return { statuses, setStatus, signedIn, state, retry: remote.refetch };
}
