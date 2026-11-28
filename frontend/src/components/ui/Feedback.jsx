import { Link } from 'react-router-dom';

export function Loading({ label = 'Cargando…' }) {
  return (
    <div className="aq-loading" role="status">
      <div className="aq-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function SkeletonGrid({ count = 3, height = 180 }) {
  return (
    <div className="row g-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="col-md-6 col-xl-4" key={i}>
          <div className="aq-skeleton" style={{ height }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'bi-inbox', title, text, action }) {
  return (
    <div className="aq-empty aq-fade-in">
      <div className="aq-empty-icon"><i className={`bi ${icon}`} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="aq-empty aq-fade-in">
      <div className="aq-empty-icon tone-coral"><i className="bi bi-wifi-off" /></div>
      <h3>No pudimos cargar la información</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline-primary" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise" /> Reintentar
        </button>
      )}
    </div>
  );
}

export function NotFoundState() {
  return (
    <div className="container py-5">
      <EmptyState
        icon="bi-signpost-split"
        title="Página no encontrada"
        text="El enlace que seguiste no existe o fue movido."
        action={<Link to="/" className="btn btn-primary">Volver al inicio</Link>}
      />
    </div>
  );
}
