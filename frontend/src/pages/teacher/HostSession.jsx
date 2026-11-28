import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { sessionApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useGroupSession } from '../../hooks/useGroupSession';
import { useCountdown } from '../../hooks/useCountdown';
import StageTop from '../../components/game/StageTop';
import Podium from '../../components/game/Podium';
import { Leaderboard, OptionButton, QuestionMedia, Timer } from '../../components/game/GameUi';
import { Loading } from '../../components/ui/Feedback';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { initials } from '../../utils/format';

export default function HostSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { state, setState, error, connected } = useGroupSession(sessionId);
  const [busy, setBusy] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const q = state?.currentQuestion;
  const countdown = useCountdown(state?.questionOpen ? state.questionEndsAt : null, state?.serverTime, q?.timeLimitSeconds);

  const act = async (fn) => {
    setBusy(true);
    try {
      const next = await fn(sessionId);
      if (next) setState(next);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error && !state) {
    return (
      <div className="aq-stage"><StageTop />
        <div className="aq-stage-body text-center justify-content-center">
          <h1 className="text-white">No se pudo abrir la partida</h1>
          <p>{error}</p>
          <div><Link to="/docente/trivias" className="btn btn-accent">Volver a mis trivias</Link></div>
        </div>
      </div>
    );
  }
  if (!state) return <div className="aq-stage"><Loading label="Abriendo la partida…" /></div>;

  const total = state.participants.length;
  const isLast = state.currentQuestionIndex + 1 >= state.totalQuestions;

  return (
    <div className="aq-stage">
      <StageTop connected={connected}>
        <span className="aq-chip"><i className="bi bi-people-fill" /> {total}</span>
        {(state.status === 'WAITING' || state.status === 'IN_PROGRESS') && (
          <button type="button" className="btn btn-stage btn-sm" onClick={() => setConfirmEnd(true)}>
            <i className="bi bi-stop-circle" /> {state.status === 'WAITING' ? 'Cancelar' : 'Terminar'}
          </button>
        )}
      </StageTop>

      <div className="aq-stage-body">
        {state.status === 'WAITING' && (
          <div className="text-center aq-fade-in my-auto">
            <p className="aq-chip mb-3">{state.triviaTitle}</p>
            <h1 className="text-white mb-2">Únete con el código</h1>
            <p className="opacity-75 mb-4">Los estudiantes entran a AulaQuiz → Actividades → “Unirme con código”.</p>
            <div className="aq-join-code mb-5" aria-label={`Código ${state.joinCode}`}>{state.joinCode}</div>
            <div className="aq-lobby-players mb-4">
              {state.participants.length === 0 && <span className="opacity-75"><span className="spinner-grow spinner-grow-sm me-2" />Esperando estudiantes…</span>}
              {state.participants.map((p) => (
                <span className="aq-lobby-player" key={p.participantId}><span className="aq-avatar" style={{ width: 28, height: 28, fontSize: '0.75rem' }}>{initials(p.nickname)}</span>{p.nickname}</span>
              ))}
            </div>
            <button type="button" className="btn btn-accent btn-lg" disabled={busy || total === 0} onClick={() => act(sessionApi.start)}>
              <i className="bi bi-play-fill" /> Iniciar partida ({state.totalQuestions} preguntas)
            </button>
          </div>
        )}

        {state.status === 'IN_PROGRESS' && q && (
          <div className="aq-fade-in" key={q.id}>
            <div className="d-flex align-items-center justify-content-between mb-3 gap-3 flex-wrap">
              <span className="aq-chip">Pregunta {state.currentQuestionIndex + 1} de {state.totalQuestions}</span>
              <span className="aq-chip"><i className="bi bi-check2-all" /> {state.answeredCount}/{total} respondieron</span>
            </div>
            <div className="aq-question-card">
              <div className="d-flex align-items-start gap-3">
                <h2 className="flex-grow-1">{q.text}</h2>
                {state.questionOpen && <Timer seconds={countdown.seconds} fraction={countdown.fraction} />}
              </div>
              <QuestionMedia question={q} />
            </div>
            <div className="aq-options mb-4">
              {q.options.map((o, i) => (
                <OptionButton key={o.id} option={o} index={i} disabled
                  reveal={state.reveal ? { correctId: state.reveal.correctOptionId } : null}
                  count={state.reveal ? state.reveal.distribution[o.id] ?? 0 : null} />
              ))}
            </div>
            {state.questionOpen ? (
              <div className="text-center">
                <button type="button" className="btn btn-stage" disabled={busy} onClick={() => act(sessionApi.closeQuestion)}>
                  <i className="bi bi-skip-forward" /> Cerrar pregunta ahora
                </button>
              </div>
            ) : (
              <div className="row g-4 align-items-start">
                <div className="col-lg-7">
                  <div className="aq-question-card mb-0">
                    <h3 className="h5 mb-3"><i className="bi bi-trophy me-2" />Clasificación parcial</h3>
                    <Leaderboard participants={state.participants} limit={5} />
                  </div>
                </div>
                <div className="col-lg-5">
                  {state.reveal?.explanation && (
                    <div className="aq-feedback neutral text-start mt-0 mb-3"><strong>Explicación:</strong> {state.reveal.explanation}</div>
                  )}
                  <button type="button" className="btn btn-accent btn-lg w-100" disabled={busy} onClick={() => act(sessionApi.next)}>
                    {isLast ? <><i className="bi bi-flag-fill" /> Ver resultados finales</> : <>Siguiente pregunta <i className="bi bi-arrow-right" /></>}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {state.status === 'FINISHED' && (
          <div className="text-center aq-fade-in">
            <span className="aq-chip mb-2">{state.triviaTitle}</span>
            <h1 className="text-white">¡Partida finalizada!</h1>
            <Podium participants={state.participants} />
            <div className="aq-question-card text-start mx-auto" style={{ maxWidth: 640 }}>
              <h3 className="h5 mb-3">Clasificación completa</h3>
              <Leaderboard participants={state.participants} />
            </div>
            <div className="d-flex flex-wrap gap-2 justify-content-center">
              <Link to={`/actividad/${state.sessionId}`} className="btn btn-accent"><i className="bi bi-bar-chart" /> Ver resultados detallados</Link>
              <Link to="/docente" className="btn btn-stage">Volver al panel</Link>
            </div>
          </div>
        )}

        {state.status === 'CANCELLED' && (
          <div className="text-center my-auto">
            <h1 className="text-white">Partida cancelada</h1>
            <Link to="/docente/trivias" className="btn btn-accent mt-3">Volver a mis trivias</Link>
          </div>
        )}
      </div>

      <ConfirmModal open={confirmEnd} busy={busy} tone={state.status === 'WAITING' ? 'danger' : 'primary'}
        icon={state.status === 'WAITING' ? 'bi-x-octagon' : 'bi-flag'}
        title={state.status === 'WAITING' ? '¿Cancelar la partida?' : '¿Terminar la partida ahora?'}
        message={state.status === 'WAITING'
          ? 'Los estudiantes en la sala verán que la partida fue cancelada.'
          : 'Se calcularán los resultados con las respuestas registradas; las preguntas restantes cuentan como no respondidas.'}
        confirmLabel={state.status === 'WAITING' ? 'Cancelar partida' : 'Terminar y ver resultados'}
        cancelLabel="Seguir jugando"
        onConfirm={async () => {
          await act(sessionApi.finish);
          setConfirmEnd(false);
          if (state.status === 'WAITING') navigate('/docente/trivias');
        }}
        onCancel={() => setConfirmEnd(false)} />
    </div>
  );
}
