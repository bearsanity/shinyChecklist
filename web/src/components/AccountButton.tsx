import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { ME_KEY, useMe } from '../hooks/useMe';
import { AuthDialog } from './AuthDialog';
import { HeaderButton } from './HeaderButton';

export function AccountButton() {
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
        Sign out
      </HeaderButton>
    );
  }
  return (
    <>
      <HeaderButton title="Progress is saved in this browser. Sign in to sync it." onClick={() => setOpen(true)}>
        Sign in
      </HeaderButton>
      <AuthDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
