import { useEffect } from 'react';
import { useT } from '../i18n';
import { useToast } from '../state/toast';

export function Toast() {
  const t = useT();
  const { message, id, clear } = useToast();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(clear, 4000);
    return () => clearTimeout(timer);
  }, [message, id, clear]);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message && (
        <div className="toast" key={id}>
          {t(message)}
        </div>
      )}
    </div>
  );
}
