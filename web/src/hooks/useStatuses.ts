import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { api } from '../api';
import { useLocalStatus } from '../state/localStatus';
import { useToast } from '../state/toast';
import { useMe } from './useMe';

const EMPTY: Record<string, number> = {};

export const STATUS_KEY = ['me', 'status'] as const;

/** Coalesces rapid clicks into one bulk PUT per ~400ms. */
class StatusBatcher {
  private pending = new Map<string, number>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(
    private qc: QueryClient,
    private onError: () => void,
  ) {}

  queue(pid: string, status: number) {
    this.pending.set(pid, status);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 400);
  }

  async flush() {
    this.timer = null;
    if (!this.pending.size) return;
    const items = [...this.pending].map(([pid, status]) => ({ pid, status }));
    this.pending.clear();
    try {
      await api.putStatuses(items);
    } catch {
      // roll back the optimistic update by reloading the truth from the server
      await this.qc.invalidateQueries({ queryKey: STATUS_KEY });
      this.onError();
    }
  }
}

/**
 * One interface for both modes: signed-in users read/write the server (optimistic, batched);
 * anonymous users read/write localStorage.
 */
export function useStatuses() {
  const qc = useQueryClient();
  const me = useMe();
  const signedIn = !!me.data?.user;
  const localStatuses = useLocalStatus((s) => s.statuses);
  const toast = useToast((s) => s.show);

  const remote = useQuery({
    queryKey: STATUS_KEY,
    queryFn: async () => (await api.statuses()).statuses,
    enabled: signedIn,
    staleTime: 60_000,
  });

  const batcher = useRef<StatusBatcher | null>(null);
  if (!batcher.current) batcher.current = new StatusBatcher(qc, () => toast('sync.error'));

  useEffect(() => {
    const b = batcher.current!;
    const onHide = () => void b.flush();
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, []);

  const setStatus = useCallback(
    (pid: string, status: number) => {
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
    [signedIn, qc],
  );

  const statuses = signedIn ? (remote.data ?? EMPTY) : localStatuses;
  return { statuses, setStatus, signedIn, loading: signedIn && remote.isLoading };
}
