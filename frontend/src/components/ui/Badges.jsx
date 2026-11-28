import { STATUS_LABELS } from '../../utils/format';

const STATUS_CLASS = {
  DRAFT: 'aq-badge-draft',
  PUBLISHED: 'aq-badge-published',
  ARCHIVED: 'aq-badge-archived',
  WAITING: 'aq-badge-waiting',
  IN_PROGRESS: 'aq-badge-live',
  FINISHED: 'aq-badge-finished',
  CANCELLED: 'aq-badge-archived',
};

export function StatusBadge({ status }) {
  return <span className={`aq-badge ${STATUS_CLASS[status] || 'aq-badge-soft'}`}>{STATUS_LABELS[status] || status}</span>;
}

export function DemoBadge() {
  return (
    <span className="aq-badge aq-badge-demo" title="Dato de demostración creado automáticamente">
      <i className="bi bi-stars" /> Demo
    </span>
  );
}

export function CategoryBadge({ category }) {
  if (!category) return <span className="aq-cat" style={{ background: '#f1f0f7', color: '#6b6890' }}>Sin categoría</span>;
  return (
    <span className="aq-cat" style={{ background: `${category.color}1a`, color: category.color }}>
      <i className={`bi ${category.icon}`} /> {category.name}
    </span>
  );
}
