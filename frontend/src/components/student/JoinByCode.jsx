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
    if (clean.length < 4) { setError('El código tiene 6 caracteres'); return; }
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
          maxLength={8} placeholder="ABC123" value={code} autoComplete="off" aria-label="Código de la actividad"
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }} aria-describedby="join-error" />
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <i className="bi bi-arrow-right-circle" />}
          <span className="d-none d-sm-inline">Unirme</span>
        </button>
      </div>
      {error && <div id="join-error" className="invalid-feedback d-block">{error}</div>}
    </form>
  );
}
