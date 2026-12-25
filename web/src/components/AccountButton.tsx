import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { ME_KEY, useMe } from '../hooks/useMe';
import { useT } from '../i18n';
import { AuthDialog } from './AuthDialog';
import { HeaderButton } from './HeaderButton';

export function AccountButton() {
  const t = useT();
  const qc = useQueryClient();
  const me = useMe();
  const [open, setOpen] = useState(false);
  const user = me.data?.user;

  if (user) {
    return (
      <HeaderButton
        title={user.email}
        onClick={async () => {
          await api.logout();
          // reset every per-user query (me, status, presets) and refetch the active ones
          await qc.resetQueries({ queryKey: ME_KEY });
        }}
      >
        {t('auth.signOut')}
      </HeaderButton>
    );
  }
  return (
    <>
      <HeaderButton title={t('auth.local')} onClick={() => setOpen(true)}>
        {t('auth.signIn')}
      </HeaderButton>
      <AuthDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
