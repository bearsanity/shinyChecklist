import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { api } from '../api';
import { showError } from '../components/Toast';
import { collectionState, StatusBatcher } from '../lib/statusSync';
import { useLocalStatus } from '../state/localStatus';
import { useMe } from './useMe';

const EMPTY: Record<string, number> = {};

export const STATUS_KEY = ['me', 'status'] as const;

/**
 * One interface for both modes: signed-in users read/write the server (optimistic, batched);
 * anonymous users read/write localStorage.
 */
export function useStatuses() {
  const qc = useQueryClient();
  const me = useMe();
  const signedIn = !!me.data?.user;
  const localStatuses = useLocalStatus((s) => s.statuses);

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
    queryFn: async () => {
      // send queued clicks first, so a reload can't return a version without them
      await batcher.current!.flush();
      return (await api.statuses()).statuses;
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
        qc.setQueryData<Record<string, number>>(STATUS_KEY, (old) => {
          const next = { ...(old ?? {}) };
          if (status > 0) next[pid] = status;
          else delete next[pid];
          return next;
        });
        batcher.current!.queue(pid, status);
      } else {
        useLocalStatus.getState().setStatus(pid, status);
      }
    },
    [ready, signedIn, qc],
  );

  const statuses = signedIn ? (remote.data ?? EMPTY) : localStatuses;
  return { statuses, setStatus, signedIn, state, retry: remote.refetch };
}
