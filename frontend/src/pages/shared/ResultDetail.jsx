import { Link, useNavigate, useParams } from 'react-router-dom';
import { resultApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { ScoreRing } from '../../components/game/GameUi';
import { CategoryBadge } from '../../components/ui/Badges';
import StatCard from '../../components/ui/StatCard';
import { ErrorState, Loading } from '../../components/ui/Feedback';
import { MODE_LABELS, formatDateTime, formatDuration } from '../../utils/format';

function message(pct) {
  if (pct >= 90) return '¡Excelente trabajo! 🏆';
  if (pct >= 70) return '¡Muy bien! 🎉';
  if (pct >= 50) return 'Buen intento 💪';
  return 'Sigue practicando 📚';
}

export default function ResultDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => resultApi.detail(id), [id]);

  if (loading) return <Loading label="Cargando resultado…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const s = data.summary;
  const pct = Number(s.percentage);
  const isStudent = user.role === 'STUDENT';

  return (
    <div className="aq-fade-in">
      <div className="aq-page-header">
        <div>
          <button type="button" className="btn btn-link px-0 small fw-semibold" onClick={() => navigate(-1)}><i className="bi bi-arrow-left" /> Volver</button>
          <h1 className="mt-1">{s.triviaTitle}</h1>
          <div className="d-flex flex-wrap gap-2 mt-2 align-items-center">
            <CategoryBadge category={s.category} />
            <span className="aq-badge aq-badge-soft">{MODE_LABELS[s.mode]}</span>
            <span className="small text-muted">{formatDateTime(s.completedAt)}</span>
            {!isStudent && <span className="small text-muted">· {data.participantName}</span>}
          </div>
        </div>
        <div className="d-flex gap-2">
          {s.mode === 'GROUP' && <Link to={`/actividad/${s.sessionId}`} className="btn btn-outline-primary"><i className="bi bi-trophy" /> Clasificación</Link>}
          {isStudent && <Link to="/estudiante/actividades" className="btn btn-primary"><i className="bi bi-controller" /> Más actividades</Link>}
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="aq-card aq-card-body h-100 d-flex align-items-center gap-4 flex-wrap">
            <ScoreRing percentage={pct} />
            <div>
              <div className="h4 mb-1">{isStudent ? message(pct) : `Resultado de ${data.participantName}`}</div>
              <div className="aq-stat-value text-primary">{s.score.toLocaleString('es')} <small className="fs-6 text-muted">/ {s.maxScore.toLocaleString('es')} pts</small></div>
              {s.rankPosition && s.mode === 'GROUP' && <div className="mt-1 fw-semibold">Puesto #{s.rankPosition}</div>}
            </div>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="row g-3 h-100">
            <div className="col-6"><StatCard icon="bi-check-circle" tone="mint" label="Correctas" value={s.correctCount} /></div>
            <div className="col-6"><StatCard icon="bi-x-circle" tone="coral" label="Incorrectas" value={s.incorrectCount} /></div>
            <div className="col-6"><StatCard icon="bi-dash-circle" tone="accent" label="Sin responder" value={s.unansweredCount} /></div>
            <div className="col-6"><StatCard icon="bi-stopwatch" tone="sky" label="Tiempo de participación" value={formatDuration(s.durationSeconds)} /></div>
          </div>
        </div>
      </div>

      <div className="aq-card">
        <div className="aq-card-header"><h2>Revisión pregunta por pregunta</h2></div>
        <div className="aq-card-body py-1">
          {data.answers.map((a) => {
            const tone = a.correct ? 'tone-mint' : a.answered ? 'tone-coral' : 'tone-accent';
            const icon = a.correct ? 'bi-check-lg' : a.answered ? 'bi-x-lg' : 'bi-dash-lg';
            return (
              <div className="aq-review-item" key={a.questionId}>
                <div className={`aq-review-icon ${tone}`}><i className={`bi ${icon}`} /></div>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-semibold">{a.position}. {a.questionText}</div>
                  <div className="small mt-1 d-flex flex-wrap gap-3">
                    <span><span className="text-muted">Respuesta:</span> {a.answered ? a.selectedOptionText : <em className="text-muted">sin responder</em>}</span>
                    {!a.correct && a.correctOptionText && <span><span className="text-muted">Correcta:</span> <strong className="text-success">{a.correctOptionText}</strong></span>}
                    {a.responseTimeMs != null && a.answered && <span className="text-muted"><i className="bi bi-stopwatch" /> {(a.responseTimeMs / 1000).toFixed(1)} s</span>}
                  </div>
                  {a.explanation && <div className="small text-muted mt-1"><i className="bi bi-lightbulb me-1" />{a.explanation}</div>}
                </div>
                <div className="fw-bold text-nowrap">+{a.pointsAwarded}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
