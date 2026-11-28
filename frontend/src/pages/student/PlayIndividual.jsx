import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { playApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useCountdown } from '../../hooks/useCountdown';
import StageTop from '../../components/game/StageTop';
import { OptionButton, QuestionMedia, Timer } from '../../components/game/GameUi';
import { Loading } from '../../components/ui/Feedback';
import ConfirmModal from '../../components/ui/ConfirmModal';

export default function PlayIndividual() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [sending, setSending] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const submittedFor = useRef(null);

  const q = state?.question;
  const countdown = useCountdown(feedback ? null : state?.questionDeadline, state?.serverTime, q?.timeLimitSeconds);

  const load = useCallback(async () => {
    try {
      const s = await playApi.state(attemptId);
      if (s.finished) {
        navigate(s.resultId ? `/resultados/${s.resultId}` : '/estudiante/historial', { replace: true });
        return;
      }
      setState(s);
      setSelected(null);
      setFeedback(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [attemptId, navigate]);

  useEffect(() => { load(); }, [load]);

  const submit = useCallback(async (optionId) => {
    if (!q || submittedFor.current === q.id) return;
    submittedFor.current = q.id;
    setSelected(optionId);
    setSending(true);
    try {
      setFeedback(await playApi.answer(attemptId, { questionId: q.id, optionId }));
    } catch (err) {
      toast.error(errorMessage(err));
      submittedFor.current = null;
      load();
    } finally {
      setSending(false);
    }
  }, [q, attemptId, toast, load]);

  // Si el tiempo se agota sin respuesta, se envía como "sin responder"; el servidor valida el tiempo real.
  useEffect(() => {
    if (countdown.expired && q && !feedback && submittedFor.current !== q.id) submit(null);
  }, [countdown.expired, q, feedback, submit]);

  const next = () => {
    if (feedback?.finished) navigate(`/resultados/${feedback.resultId}`, { replace: true });
    else load();
  };

  const finishNow = async () => {
    try {
      const s = await playApi.finish(attemptId);
      navigate(`/resultados/${s.resultId}`, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (error) {
    return (
      <div className="aq-stage"><StageTop />
        <div className="aq-stage-body text-center justify-content-center">
          <h1 className="text-white">No se pudo cargar la actividad</h1>
          <p>{error}</p>
          <div><Link to="/estudiante/actividades" className="btn btn-accent">Volver a actividades</Link></div>
        </div>
      </div>
    );
  }
  if (!state) return <div className="aq-stage"><Loading label="Preparando la actividad…" /></div>;

  return (
    <div className="aq-stage">
      <StageTop>
        <span className="aq-chip"><i className="bi bi-star-fill text-warning" /> {(feedback?.totalScore ?? state.score).toLocaleString('es')} pts</span>
        <button type="button" className="btn btn-stage btn-sm" onClick={() => setConfirmExit(true)}><i className="bi bi-box-arrow-left" /> Salir</button>
      </StageTop>
      <div className="aq-stage-body">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <span className="aq-chip">{state.triviaTitle}</span>
          <div className="aq-progress-dots" aria-label={`Pregunta ${state.currentIndex + 1} de ${state.totalQuestions}`}>
            {Array.from({ length: state.totalQuestions }).map((_, i) => (
              <span key={i} className={i < state.currentIndex ? 'done' : i === state.currentIndex ? 'current' : ''} />
            ))}
          </div>
        </div>

        <div className="aq-fade-in" key={q.id}>
          <div className="aq-question-card">
            <div className="d-flex align-items-start gap-3">
              <div className="flex-grow-1">
                <div className="small text-muted fw-semibold mb-1">Pregunta {state.currentIndex + 1} de {state.totalQuestions} · {q.points} pts</div>
                <h2>{q.text}</h2>
              </div>
              {!feedback && <Timer seconds={countdown.seconds} fraction={countdown.fraction} />}
            </div>
            <QuestionMedia question={q} />
          </div>

          <div className="aq-options">
            {q.options.map((o, i) => (
              <OptionButton key={o.id} option={o} index={i} onSelect={submit}
                disabled={!!feedback || sending || countdown.expired}
                selected={selected != null ? selected === o.id : undefined}
                reveal={feedback ? { correctId: feedback.correctOptionId, selectedId: feedback.selectedOptionId } : null} />
            ))}
          </div>

          {feedback && (
            <div className={`aq-feedback ${feedback.correct ? 'ok' : 'bad'}`} role="status">
              <h3>{feedback.correct ? '¡Correcto!' : feedback.timedOut || feedback.selectedOptionId == null ? 'Se acabó el tiempo' : 'Incorrecto'}</h3>
              <div className="pts">+{feedback.pointsAwarded}</div>
              {feedback.explanation && <p className="mb-3">{feedback.explanation}</p>}
              <button type="button" className="btn btn-light btn-lg" onClick={next} autoFocus>
                {feedback.finished ? <>Ver mi resultado <i className="bi bi-flag-fill" /></> : <>Siguiente pregunta <i className="bi bi-arrow-right" /></>}
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal open={confirmExit} tone="primary" icon="bi-door-open" title="¿Quieres salir?"
        message="Puedes salir y retomar esta actividad más tarde desde Actividades, o finalizarla ahora: las preguntas restantes contarán como no respondidas."
        confirmLabel="Finalizar ahora" cancelLabel="Seguir respondiendo"
        onConfirm={finishNow} onCancel={() => setConfirmExit(false)}>
        <Link to="/estudiante/actividades" className="btn btn-outline-primary w-100 mb-3">
          <i className="bi bi-bookmark" /> Salir y continuar después
        </Link>
      </ConfirmModal>
    </div>
  );
}
