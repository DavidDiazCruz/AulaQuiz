import { useEffect } from 'react';

/** Diálogo de confirmación accesible (cierra con Escape y con clic fuera). */
export default function ConfirmModal({
  open, title, message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar',
  tone = 'danger', icon = 'bi-exclamation-triangle', busy = false, onConfirm, onCancel, children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  const toneClass = tone === 'danger' ? 'tone-coral' : 'tone-primary';
  return (
    <div className="aq-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className="aq-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className={`aq-modal-icon ${toneClass}`}><i className={`bi ${icon}`} /></div>
        <h2 id="confirm-title" className="h4">{title}</h2>
        <p className="text-muted mb-4">{message}</p>
        {children}
        <div className="d-flex justify-content-end flex-wrap gap-2">
          <button type="button" className="btn btn-light" onClick={onCancel} disabled={busy} autoFocus>{cancelLabel}</button>
          <button type="button" className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
