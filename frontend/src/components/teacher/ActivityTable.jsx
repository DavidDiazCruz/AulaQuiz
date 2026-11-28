import { Link } from 'react-router-dom';
import { StatusBadge } from '../ui/Badges';
import { MODE_LABELS, formatDateTime, formatPercent } from '../../utils/format';

/** Tabla de actividades (partidas grupales e intentos individuales) sobre trivias del docente. */
export default function ActivityTable({ sessions }) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Trivia</th>
            <th>Modalidad</th>
            <th>Estado</th>
            <th className="text-center">Participantes</th>
            <th className="text-center">Promedio</th>
            <th>Fecha</th>
            <th><span className="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.sessionId}>
              <td className="fw-semibold">{s.triviaTitle}</td>
              <td>
                <span className="aq-badge aq-badge-soft">
                  <i className={`bi ${s.mode === 'GROUP' ? 'bi-people-fill' : 'bi-person-fill'}`} />
                  {MODE_LABELS[s.mode]}{s.mode === 'INDIVIDUAL' ? ` · ${s.hostName}` : ''}
                </span>
              </td>
              <td><StatusBadge status={s.status} /></td>
              <td className="text-center">{s.participantCount}</td>
              <td className="text-center fw-semibold">{formatPercent(s.averagePercentage)}</td>
              <td className="text-muted small">{formatDateTime(s.createdAt)}</td>
              <td className="text-end">
                {s.mode === 'GROUP' && (s.status === 'WAITING' || s.status === 'IN_PROGRESS') ? (
                  <Link to={`/docente/partida/${s.sessionId}`} className="btn btn-sm btn-primary">Abrir partida</Link>
                ) : (
                  <Link to={`/actividad/${s.sessionId}`} className="btn btn-sm btn-outline-primary">Ver resultados</Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
