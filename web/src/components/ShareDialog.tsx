import { useState } from 'react';
import type { ShinyItem } from '@shiny/shared';
import { useT } from '../i18n';
import { downloadText, toCsv } from '../lib/csv';
import { useSettings } from '../state/settings';
import { Dialog } from './Dialog';

export function ShareDialog({
  open,
  onClose,
  items,
  statuses,
}: {
  open: boolean;
  onClose: () => void;
  items: ShinyItem[];
  statuses: Record<string, number>;
}) {
  const t = useT();
  const nameLang = useSettings((s) => s.nameLang);
  const [copied, setCopied] = useState(false);
  const url = window.location.href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // clipboard API unavailable (http, old browser): select the field instead
      (document.getElementById('share-url') as HTMLInputElement | null)?.select();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('share.title')}>
      <div className="stack">
        <label className="visually-hidden" htmlFor="share-url">
          URL
        </label>
        <input id="share-url" type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
        <div className="row">
          <button type="button" className="btn primary" onClick={copy}>
            {copied ? t('share.copied') : t('share.copy')}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              downloadText(`shinies-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(items, statuses, nameLang))
            }
          >
            {t('share.csv')} ({items.length})
          </button>
        </div>
        <p className="hint" aria-live="polite">
          {copied ? t('share.copied') : ''}
        </p>
      </div>
    </Dialog>
  );
}
