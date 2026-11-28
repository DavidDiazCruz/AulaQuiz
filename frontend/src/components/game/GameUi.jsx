import { OPTION_STYLES, mediaUrl, videoEmbedUrl } from '../../utils/format';

/** Temporizador circular. */
export function Timer({ seconds, fraction }) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const state = seconds <= 5 ? 'danger' : fraction < 0.5 ? 'warn' : '';
  return (
    <div className={`aq-timer ${state}`} role="timer" aria-label={`${seconds ?? 0} segundos restantes`}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle className="track" cx="42" cy="42" r={r} fill="none" strokeWidth="8" />
        <circle className="bar" cx="42" cy="42" r={r} fill="none" strokeWidth="8"
          strokeDasharray={c} strokeDashoffset={c * (1 - (fraction ?? 1))} />
      </svg>
      <div className="num">{seconds ?? '–'}</div>
    </div>
  );
}

/**
 * Botón de opción. `reveal` = { correctId, selectedId } para mostrar el resultado.
 */
export function OptionButton({ option, index, onSelect, disabled, selected, reveal, count }) {
  const style = OPTION_STYLES[index % OPTION_STYLES.length];
  let cls = `aq-option opt-${style.key}`;
  let verdict = null;
  if (reveal) {
    const isCorrect = option.id === reveal.correctId;
    if (isCorrect) { cls += ' is-correct'; verdict = 'bi-check-circle-fill'; }
    else if (option.id === reveal.selectedId) { cls += ' is-wrong'; verdict = 'bi-x-circle-fill'; }
    else cls += ' dimmed';
  } else if (selected) {
    cls += ' selected';
  } else if (disabled && selected === false) {
    cls += ' dimmed';
  }
  return (
    <button type="button" className={cls} onClick={() => onSelect?.(option.id)} disabled={disabled}
      aria-pressed={selected || undefined}>
      <span className="shape" aria-hidden="true"><i className={`bi ${style.shape}`} /></span>
      <span className="txt">{option.text}</span>
      {count != null && <span className="count">{count}</span>}
      {verdict && <i className={`bi ${verdict} verdict`} aria-hidden="true" />}
    </button>
  );
}

/** Imagen, video embebido y enlace externo de una pregunta. */
export function QuestionMedia({ question, compact = false }) {
  const embed = videoEmbedUrl(question.videoUrl);
  if (!question.imageUrl && !question.videoUrl && !question.resourceUrl) return null;
  return (
    <div className={`d-flex flex-column align-items-center gap-3 ${compact ? 'mt-2' : 'mt-3'}`}>
      {question.imageUrl && (
        <img src={mediaUrl(question.imageUrl)} alt="Imagen de apoyo de la pregunta" className="aq-media-img" loading="lazy" />
      )}
      {embed && (
        <div className="aq-media-video">
          <iframe src={embed} title="Video de la pregunta" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
      {question.videoUrl && !embed && (
        <a href={question.videoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">
          <i className="bi bi-play-btn" /> Ver video
        </a>
      )}
      {question.resourceUrl && (
        <a href={question.resourceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">
          <i className="bi bi-box-arrow-up-right" /> Abrir recurso de apoyo
        </a>
      )}
    </div>
  );
}

export function Leaderboard({ participants, highlightUserId, limit }) {
  const list = limit ? participants.slice(0, limit) : participants;
  if (!list.length) return <p className="text-muted mb-0">Aún no hay participantes.</p>;
  return (
    <ol className="aq-leaderboard">
      {list.map((p, i) => (
        <li key={p.participantId} className={p.userId === highlightUserId ? 'me' : ''} style={{ animationDelay: `${i * 0.04}s` }}>
          <span className={`aq-rank ${p.rank <= 3 ? `r${p.rank}` : ''}`}>{p.rank}</span>
          <span className="name">{p.nickname}{p.userId === highlightUserId && ' (tú)'}</span>
          <span className="pts">{p.score.toLocaleString('es')}</span>
        </li>
      ))}
    </ol>
  );
}

export function ScoreRing({ percentage }) {
  const r = 64;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(percentage) || 0));
  const color = pct >= 70 ? 'var(--aq-success)' : pct >= 40 ? 'var(--aq-accent-600)' : 'var(--aq-danger)';
  return (
    <div className="aq-score-ring">
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={r} fill="none" stroke="var(--aq-primary-50)" strokeWidth="12" />
        <circle cx="75" cy="75" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="num"><div><strong>{Math.round(pct)}%</strong><small className="text-muted">aciertos</small></div></div>
    </div>
  );
}
