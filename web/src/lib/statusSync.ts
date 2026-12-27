import type { Checklist, StatusItem } from '@shiny/shared';

/** Coalesces rapid clicks into one bulk PUT per ~400ms. */
export class StatusBatcher {
  private pending = new Map<string, StatusItem>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(
    private send: (items: StatusItem[]) => Promise<unknown>,
    private onError: () => void,
  ) {}

  queue(checklist: Checklist, pid: string, status: number) {
    this.pending.set(`${checklist}:${pid}`, { checklist, pid, status });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 400);
  }

  async flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.pending.size) return;
    const items = [...this.pending.values()];
    this.pending.clear();
    try {
      await this.send(items);
    } catch {
      this.onError();
    }
  }
}

export type CollectionState = 'loading' | 'ready' | 'error';

/**
 * Whether tiles may be edited. Until we know who the user is and (if signed in) what they have, a
 * click would be computed from "none" and overwrite saved data, so anything but 'ready' is read-only.
 */
export function collectionState(
  me: { isPending: boolean; signedIn: boolean },
  remote: { data: unknown; isError: boolean },
): CollectionState {
  if (me.isPending) return 'loading';
  // data survives a failed background refetch, so check it rather than the query's last outcome
  if (!me.signedIn || remote.data !== undefined) return 'ready';
  return remote.isError ? 'error' : 'loading';
}
