import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon/Icon';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
  mode?: 'light' | 'dark';
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

/** Confirmación dentro de la página (en vez del aviso del navegador). */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve }));
  const finish = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return { confirm, isOpen: !!pending, dialog: pending ? <ConfirmDialog {...pending} onFinish={finish} /> : null };
}

function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Cancelar', tone = 'default', mode = 'dark', onFinish }: Pending & { onFinish: (ok: boolean) => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onFinish(false); }
  };

  return createPortal(
    <div className="cd-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onFinish(false); }} onKeyDown={onKey}>
      <div className="cd" data-mode={mode} role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-msg">
        <span className={`cd-icon cd-icon--${tone}`} aria-hidden="true">
          <Icon name={tone === 'danger' ? 'warning' : 'info'} size={22} />
        </span>
        <h2 id="cd-title" className="cd-title">{title}</h2>
        <p id="cd-msg" className="cd-msg">{message}</p>
        <div className="cd-actions">
          <button type="button" ref={cancelRef} className="cd-btn cd-btn--ghost" onClick={() => onFinish(false)}>{cancelLabel}</button>
          <button type="button" className={`cd-btn cd-btn--${tone}`} onClick={() => onFinish(true)}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
