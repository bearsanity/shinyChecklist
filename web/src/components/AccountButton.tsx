import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { ME_KEY, useMe } from '../hooks/useMe';
import { useT } from '../i18n';
import { AuthDialog } from './AuthDialog';

export function AccountButton() {
  const t = useT();
  const qc = useQueryClient();
  const me = useMe();
  const [open, setOpen] = useState(false);
  const user = me.data?.user;

  if (user) {
    return (
      <button
        type="button"
        className="btn"
        title={user.email}
        onClick={async () => {
          await api.logout();
          // reset every per-user query (me, status, presets) and refetch the active ones
          await qc.resetQueries({ queryKey: ME_KEY });
        }}
      >
        {t('auth.signOut')}
      </button>
    );
  }
  return (
    <>
      <button type="button" className="btn" title={t('auth.local')} onClick={() => setOpen(true)}>
        {t('auth.signIn')}
      </button>
      <AuthDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
