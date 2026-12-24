import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { STATUS_KEY } from '../hooks/useStatuses';
import { useT } from '../i18n';
import { countLocal, useLocalStatus } from '../state/localStatus';
import { useToast } from '../state/toast';

/** Shown to a signed-in user whose browser still holds an anonymous collection that was never imported. */
export function ImportBanner() {
  const t = useT();
  const qc = useQueryClient();
  const statuses = useLocalStatus((s) => s.statuses);
  const importedAt = useLocalStatus((s) => s.importedAt);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast((s) => s.show);
  const n = countLocal(statuses);
  if (!n || importedAt || dismissed) return null;

  const doImport = async () => {
    setBusy(true);
    try {
      const items = Object.entries(statuses).map(([pid, status]) => ({ pid, status }));
      // merge=max: importing never downgrades what the account already has
      for (let i = 0; i < items.length; i += 5000) await api.putStatuses(items.slice(i, i + 5000), 'max');
      useLocalStatus.getState().markImported();
      // reset, not invalidate: tiles stay locked until the merged collection is loaded
      await qc.resetQueries({ queryKey: STATUS_KEY });
    } catch {
      toast('auth.error.generic');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="banner" role="region" aria-label={t('auth.importNow')}>
      <span>{t('auth.importBanner', { n })}</span>
      <button type="button" className="btn primary" onClick={doImport} disabled={busy}>
        {t('auth.importNow')}
      </button>
      <button type="button" className="btn" onClick={() => setDismissed(true)}>
        {t('auth.dismiss')}
      </button>
    </div>
  );
}
