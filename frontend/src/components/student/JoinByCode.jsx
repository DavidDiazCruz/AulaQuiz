import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { playApi, sessionApi } from '../../api/services';
import { errorMessage } from '../../api/client';

/** Ingreso a una actividad mediante código (partida grupal o trivia individual). */
export default function JoinByCode({ compact = false }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (busy) return;
    if (clean.length !== 6) {
      setError('El código debe tener 6 caracteres entre letras y números.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const target = await playApi.resolveCode(clean);
      if (target.type === 'GROUP') {
        const state = await sessionApi.join(clean);
        navigate(`/estudiante/partida/${state.sessionId}`);
      } else {
        const attempt = await playApi.start(target.triviaId);
        navigate(`/estudiante/jugar/${attempt.attemptId}`);
      }
    } catch (err) {
      setError(errorMessage(err, 'No se pudo ingresar con ese código'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate id="unirse">
      {!compact && <label htmlFor="join-code" className="form-label">Código de la actividad</label>}
      <div className="d-flex gap-2">
        <input id="join-code" className={`form-control form-control-lg text-uppercase ${error ? 'is-invalid' : ''}`}
          style={{ letterSpacing: '0.2em', fontWeight: 700, fontFamily: 'ui-monospace, Consolas, monospace' }}
          placeholder="ABC234" value={code} autoComplete="off" aria-label="Código de la actividad"
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }} aria-invalid={Boolean(error)}
          aria-describedby={error ? 'join-error' : undefined} />
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy} aria-label={busy ? 'Ingresando' : 'Unirme'}>
          {busy ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <i className="bi bi-arrow-right-circle" aria-hidden="true" />}
          <span className="d-none d-sm-inline">Unirme</span>
        </button>
      </div>
      {error && <div id="join-error" className="invalid-feedback d-block" role="alert">{error}</div>}
    </form>
  );
}
