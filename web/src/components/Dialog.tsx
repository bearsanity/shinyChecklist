import { useEffect, useRef, type ReactNode } from 'react';
import { useT } from '../i18n';

/** Native <dialog> (focus trap, Esc to close, inert background) driven by an `open` prop. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}>
      <div className="panel-head">
        <h2>{title}</h2>
        <button type="button" className="btn" onClick={onClose} aria-label={t('close')}>
          ✕
        </button>
      </div>
      {open && children}
    </dialog>
  );
}
