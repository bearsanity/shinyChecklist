import { Alert, Button } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { STATUS_KEY } from '../hooks/useStatuses';
import { useT } from '../i18n';
import { countLocal, useLocalStatus } from '../state/localStatus';
import { showError } from './Toast';

/** Shown to a signed-in user whose browser still holds an anonymous collection that was never imported. */
export function ImportBanner() {
  const t = useT();
  const qc = useQueryClient();
  const statuses = useLocalStatus((s) => s.statuses);
  const importedAt = useLocalStatus((s) => s.importedAt);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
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
      showError('auth.error.generic');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Alert.Root status="info" role="region" aria-label={t('auth.importNow')} mb="3" alignItems="center" flexWrap="wrap">
      <Alert.Indicator />
      <Alert.Title flex="1">{t('auth.importBanner', { n })}</Alert.Title>
      <Button size="xs" onClick={doImport} loading={busy}>
        {t('auth.importNow')}
      </Button>
      <Button size="xs" variant="outline" onClick={() => setDismissed(true)}>
        {t('auth.dismiss')}
      </Button>
    </Alert.Root>
  );
}
