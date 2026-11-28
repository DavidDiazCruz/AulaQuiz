import { Link, useNavigate, useParams } from 'react-router-dom';
import { resultApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import StatCard from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback';
import { MODE_LABELS, formatDateTime, formatDuration, formatPercent } from '../../utils/format';

export default function SessionResults() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => resultApi.session(sessionId), [sessionId]);

  if (loading) return <Loading label="Cargando clasificación…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const ranking = data.ranking;
  const avg = ranking.length ? ranking.reduce((s, r) => s + Number(r.percentage), 0) / ranking.length : null;
  const best = ranking[0];

  return (
    <div className="aq-fade-in">
      <div className="aq-page-header">
        <div>
          <button type="button" className="btn btn-link px-0 small fw-semibold" onClick={() => navigate(-1)}><i className="bi bi-arrow-left" /> Volver</button>
          <h1 className="mt-1">{data.triviaTitle}</h1>
          <div className="d-flex flex-wrap gap-2 mt-2 align-items-center">
            <span className="aq-badge aq-badge-soft">{MODE_LABELS[data.mode]}</span>
            <StatusBadge status={data.status} />
            <span className="small text-muted">{formatDateTime(data.startedAt)}</span>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4 aq-stagger">
        <div className="col-6 col-lg-3"><StatCard icon="bi-people" tone="sky" label="Participantes" value={ranking.length} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-bullseye" tone="mint" label="Promedio de aciertos" value={formatPercent(avg)} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-trophy" tone="accent" label="Mejor puntaje" value={best ? best.score.toLocaleString('es') : '—'} hint={best?.participantName} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-hourglass-split" label="Duración" value={formatDuration(best?.durationSeconds)} /></div>
      </div>

      <div className="aq-card">
        <div className="aq-card-header"><h2>Clasificación</h2></div>
        {ranking.length === 0 ? (
          <EmptyState icon="bi-trophy" title="Sin resultados registrados" text="Esta actividad no tiene resultados finales todavía." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr><th>#</th><th>Participante</th><th className="text-center">Puntaje</th><th className="text-center">Correctas</th><th className="text-center">Aciertos</th><th /></tr>
              </thead>
              <tbody>
                {ranking.map((r, i) => (
                  <tr key={`${r.participantName}-${i}`}>
                    <td><span className={`aq-rank ${r.rank <= 3 ? `r${r.rank}` : ''}`}>{r.rank}</span></td>
                    <td className="fw-semibold">{r.participantName}</td>
                    <td className="text-center fw-bold">{r.score.toLocaleString('es')}</td>
                    <td className="text-center">{r.correctCount}/{r.totalQuestions}</td>
                    <td className="text-center">{formatPercent(r.percentage)}</td>
                    <td className="text-end">
                      {r.resultId && <Link to={`/resultados/${r.resultId}`} className="btn btn-sm btn-outline-primary">Detalle</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
