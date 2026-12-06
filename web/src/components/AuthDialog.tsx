import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import { ME_KEY } from '../hooks/useMe';
import { STATUS_KEY } from '../hooks/useStatuses';
import { useT } from '../i18n';
import { countLocal, useLocalStatus } from '../state/localStatus';

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const localStatuses = useLocalStatus((s) => s.statuses);
  const importedAt = useLocalStatus((s) => s.importedAt);
  const localCount = importedAt ? 0 : countLocal(localStatuses);
  const [importLocal, setImportLocal] = useState(true);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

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
    <dialog ref={ref} onClose={onClose} aria-labelledby="auth-title">
      <form onSubmit={submit} className="stack">
        <h2 id="auth-title">{title}</h2>
        <label className="stack" style={{ display: 'block' }}>
          <span>{t('auth.email')}</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="stack" style={{ display: 'block' }}>
          <span>{t('auth.password')}</span>
          <input
            type="password"
            required
            minLength={8}
            maxLength={200}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {mode === 'register' && localCount > 0 && (
          <label className="check">
            <input type="checkbox" checked={importLocal} onChange={(e) => setImportLocal(e.target.checked)} />
            {t('auth.import', { n: localCount })}
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button type="submit" className="btn primary" disabled={busy}>
            {title}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            {t('close')}
          </button>
        </div>
        <button
          type="button"
          className="btn link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
        >
          {mode === 'login' ? t('auth.needAccount') : t('auth.haveAccount')}
        </button>
      </form>
    </dialog>
  );
}
