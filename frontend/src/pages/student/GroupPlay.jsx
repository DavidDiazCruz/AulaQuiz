import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sessionApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useGroupSession } from '../../hooks/useGroupSession';
import { useCountdown } from '../../hooks/useCountdown';
import StageTop from '../../components/game/StageTop';
import Podium from '../../components/game/Podium';
import { Leaderboard, OptionButton, QuestionMedia, Timer } from '../../components/game/GameUi';
import { Loading } from '../../components/ui/Feedback';
import { initials } from '../../utils/format';

export default function GroupPlay() {
  const { sessionId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { state, error, connected, refresh } = useGroupSession(sessionId, {
    refetchOn: ['QUESTION_CLOSED', 'SESSION_FINISHED', 'QUESTION_STARTED'],
  });
  const [selected, setSelected] = useState(null);
  const [sending, setSending] = useState(false);
  const q = state?.currentQuestion;
  const countdown = useCountdown(state?.questionOpen ? state.questionEndsAt : null, state?.serverTime, q?.timeLimitSeconds);

  // Al cambiar de pregunta se limpia la selección local; si el servidor ya registró una respuesta, se respeta.
  useEffect(() => { setSelected(null); }, [q?.id]);
  const myAnswer = selected ?? state?.me?.selectedOptionId ?? null;

  const answer = async (optionId) => {
    if (myAnswer || sending || !state.questionOpen || countdown.expired) return;
    setSelected(optionId);
    setSending(true);
    try {
      await sessionApi.answer(sessionId, { questionId: q.id, optionId });
    } catch (err) {
      setSelected(null);
      toast.error(errorMessage(err));
      refresh();
    } finally {
      setSending(false);
    }
  };

  if (error && !state) {
    return (
      <div className="aq-stage"><StageTop />
        <div className="aq-stage-body text-center justify-content-center">
          <h1 className="text-white">No pudimos abrir la partida</h1>
          <p>{error}</p>
          <div><Link to="/estudiante/actividades" className="btn btn-accent">Volver</Link></div>
        </div>
      </div>
    );
  }
  if (!state) return <div className="aq-stage"><Loading label="Entrando a la partida…" /></div>;

  const me = state.participants.find((p) => p.userId === user.id);
  const revealed = !!state.reveal && state.status === 'IN_PROGRESS' && !state.questionOpen;
  const timeUp = state.questionOpen && countdown.expired;

  return (
    <div className="aq-stage">
      <StageTop connected={connected}>
        {me && <span className="aq-chip"><i className="bi bi-star-fill text-warning" /> {me.score.toLocaleString('es')} pts</span>}
      </StageTop>
      <div className="aq-stage-body">
        {state.status === 'WAITING' && (
          <div className="text-center my-auto aq-fade-in">
            <div className="aq-avatar lg mx-auto mb-3">{initials(user.fullName)}</div>
            <h1 className="text-white">¡Ya estás dentro!</h1>
            <p className="opacity-75 mb-4">{state.triviaTitle} · Espera a que {state.hostName} inicie la partida.</p>
            <div className="aq-lobby-players">
              {state.participants.map((p) => (
                <span key={p.participantId} className="aq-lobby-player">
                  <span className="aq-avatar" style={{ width: 28, height: 28, fontSize: '0.75rem' }}>{initials(p.nickname)}</span>
                  {p.nickname}{p.userId === user.id && ' (tú)'}
                </span>
              ))}
            </div>
            <p className="mt-4 opacity-75"><span className="spinner-grow spinner-grow-sm me-2" />Esperando al docente…</p>
          </div>
        )}

        {state.status === 'IN_PROGRESS' && q && (
          <div className="aq-fade-in" key={q.id}>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <span className="aq-chip">Pregunta {state.currentQuestionIndex + 1} de {state.totalQuestions}</span>
              {state.questionOpen && <span className="aq-chip"><i className="bi bi-people" /> {state.answeredCount}/{state.participants.length}</span>}
            </div>
            <div className="aq-question-card">
              <div className="d-flex align-items-start gap-3">
                <h2 className="flex-grow-1">{q.text}</h2>
                {state.questionOpen && <Timer seconds={countdown.seconds} fraction={countdown.fraction} />}
              </div>
              <QuestionMedia question={q} compact />
            </div>
            <div className="aq-options">
              {q.options.map((o, i) => (
                <OptionButton key={o.id} option={o} index={i}
                  onSelect={answer}
                  disabled={!state.questionOpen || !!myAnswer || timeUp}
                  selected={myAnswer ? myAnswer === o.id : undefined}
                  reveal={revealed ? { correctId: state.reveal.correctOptionId, selectedId: myAnswer } : null} />
              ))}
            </div>
            {state.questionOpen && myAnswer && (
              <div className="aq-feedback neutral"><h3>Respuesta enviada</h3><p className="mb-0">Espera a que se cierre la pregunta…</p></div>
            )}
            {state.questionOpen && !myAnswer && timeUp && (
              <div className="aq-feedback neutral"><h3>¡Tiempo!</h3><p className="mb-0">No alcanzaste a responder esta pregunta.</p></div>
            )}
            {revealed && (
              <div className={`aq-feedback ${state.me?.lastCorrect ? 'ok' : 'bad'}`}>
                <h3>{state.me?.lastCorrect ? '¡Correcto!' : myAnswer ? 'Incorrecto' : 'Sin respuesta'}</h3>
                <div className="pts">+{state.me?.lastPoints ?? 0}</div>
                {me && <p className="mb-0">Vas en el puesto <strong>#{me.rank}</strong> de {state.participants.length}</p>}
                {state.reveal.explanation && <p className="mt-2 mb-0 small opacity-90">{state.reveal.explanation}</p>}
              </div>
            )}
          </div>
        )}

        {state.status === 'FINISHED' && (
          <div className="text-center aq-fade-in">
            <h1 className="text-white">¡Fin de la partida!</h1>
            {me && <p className="fs-5">Terminaste en el puesto <strong>#{me.rank}</strong> con <strong>{me.score.toLocaleString('es')}</strong> puntos.</p>}
            <Podium participants={state.participants} />
            <div className="aq-question-card text-start mx-auto" style={{ maxWidth: 560 }}>
              <Leaderboard participants={state.participants} highlightUserId={user.id} />
            </div>
            <div className="d-flex flex-wrap gap-2 justify-content-center">
              {state.me?.resultId && <Link to={`/resultados/${state.me.resultId}`} className="btn btn-accent"><i className="bi bi-clipboard-data" /> Ver mi resultado</Link>}
              <Link to="/estudiante" className="btn btn-stage">Volver a mi panel</Link>
            </div>
          </div>
        )}

        {state.status === 'CANCELLED' && (
          <div className="text-center my-auto">
            <h1 className="text-white">El docente canceló la partida</h1>
            <Link to="/estudiante" className="btn btn-accent mt-3">Volver a mi panel</Link>
          </div>
        )}
      </div>
    </div>
  );
}
