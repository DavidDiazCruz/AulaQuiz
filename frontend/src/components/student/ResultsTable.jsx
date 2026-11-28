import { Link } from 'react-router-dom';
import { MODE_LABELS, formatDateTime, formatDuration, formatPercent } from '../../utils/format';

export default function ResultsTable({ results }) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Actividad</th>
            <th>Modalidad</th>
            <th className="text-center">Puntaje</th>
            <th className="text-center">Aciertos</th>
            <th className="text-center">Tiempo</th>
            <th>Fecha</th>
            <th><span className="visually-hidden">Ver</span></th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.id}>
              <td className="fw-semibold">{r.triviaTitle}</td>
              <td>
                <span className="aq-badge aq-badge-soft">
                  <i className={`bi ${r.mode === 'GROUP' ? 'bi-people-fill' : 'bi-person-fill'}`} /> {MODE_LABELS[r.mode]}
                  {r.mode === 'GROUP' && r.rankPosition ? ` · #${r.rankPosition}` : ''}
                </span>
              </td>
              <td className="text-center fw-bold">{r.score.toLocaleString('es')}</td>
              <td className="text-center">
                <span className="fw-semibold">{formatPercent(r.percentage)}</span>
                <div className="small text-muted">{r.correctCount}/{r.totalQuestions}</div>
              </td>
              <td className="text-center small">{formatDuration(r.durationSeconds)}</td>
              <td className="small text-muted">{formatDateTime(r.completedAt)}</td>
              <td className="text-end"><Link to={`/resultados/${r.id}`} className="btn btn-sm btn-outline-primary">Detalle</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
