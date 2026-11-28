export default function StatCard({ icon, label, value, tone = 'primary', hint }) {
  return (
    <div className="aq-card aq-stat">
      <div className={`aq-stat-icon tone-${tone}`}><i className={`bi ${icon}`} /></div>
      <div className="min-w-0">
        <div className="aq-stat-value">{value}</div>
        <div className="aq-stat-label">{label}</div>
        {hint && <div className="small text-muted mt-1">{hint}</div>}
      </div>
    </div>
  );
}
