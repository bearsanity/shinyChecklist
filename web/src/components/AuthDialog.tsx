import { Alert, Button, Field, Input, Stack } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import { ME_KEY } from '../hooks/useMe';
import { STATUS_KEY } from '../hooks/useStatuses';
import { useT } from '../i18n';
import { countLocal, useLocalStatus } from '../state/localStatus';
import { CheckRow } from './controls';
import { Dialog } from './Dialog';

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const localStatuses = useLocalStatus((s) => s.statuses);
  const importedAt = useLocalStatus((s) => s.importedAt);
  const localCount = importedAt ? 0 : countLocal(localStatuses);
  const [importLocal, setImportLocal] = useState(true);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'register') {
        const statuses = importLocal && localCount ? localStatuses : undefined;
        await api.register(email, password, statuses);
        if (statuses) useLocalStatus.getState().markImported();
      } else {
        await api.login(email, password);
      }
      setPassword('');
      await qc.invalidateQueries({ queryKey: ME_KEY });
      await qc.invalidateQueries({ queryKey: STATUS_KEY });
      onClose();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'generic';
      const key = `auth.error.${code}`;
      setError(
        ['invalid_credentials', 'email_taken', 'too_many_requests'].includes(code)
          ? t(key as 'auth.error.generic')
          : t('auth.error.generic'),
      );
    } finally {
      setBusy(false);
    }
  };

  const title = mode === 'login' ? t('auth.signIn') : t('auth.register');
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <Stack as="form" gap="4" onSubmit={submit}>
        <Field.Root required>
          <Field.Label>{t('auth.email')}</Field.Label>
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field.Root>
        <Field.Root required>
          <Field.Label>{t('auth.password')}</Field.Label>
          <Input
            type="password"
            minLength={8}
            maxLength={200}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field.Root>
        {mode === 'register' && localCount > 0 && (
          <CheckRow checked={importLocal} onChange={setImportLocal}>
            {t('auth.import', { n: localCount })}
          </CheckRow>
        )}
        {error && (
          <Alert.Root status="error" role="alert" size="sm">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
          </Alert.Root>
        )}
        <Button type="submit" loading={busy}>
          {title}
        </Button>
        <Button
          variant="plain"
          size="sm"
          color="colorPalette.fg"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
        >
          {mode === 'login' ? t('auth.needAccount') : t('auth.haveAccount')}
        </Button>
      </Stack>
    </Dialog>
  );
}
