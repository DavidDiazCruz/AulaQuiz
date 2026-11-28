import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell';
import { homeFor, useAuth } from '../../context/AuthContext';
import { errorMessage } from '../../api/client';

// Visible en desarrollo; en producción solo si VITE_SHOW_DEMO_ACCOUNTS=true.
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS
  ? import.meta.env.VITE_SHOW_DEMO_ACCOUNTS === 'true'
  : import.meta.env.DEV;

const DEMO_ACCOUNTS = [
  { label: 'Docente', email: 'docente@aulaquiz.demo' },
  { label: 'Estudiante', email: 'estudiante@aulaquiz.demo' },
  { label: 'Admin', email: 'admin@aulaquiz.demo' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(location.state?.expired ? 'Tu sesión expiró. Inicia sesión de nuevo.' : '');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validate = () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Ingresa un correo válido';
    if (!form.password) e.password = 'Ingresa tu contraseña';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : homeFor(user.role), { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, 'No fue posible iniciar sesión'));
    } finally {
      setBusy(false);
    }
  };

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <AuthShell title="Bienvenido de nuevo a AulaQuiz" text="Retoma tus trivias, revisa resultados y vuelve a jugar.">
      <h1 className="mb-1">Iniciar sesión</h1>
      <p className="text-muted mb-4">¿No tienes cuenta? <Link to="/registro" className="fw-semibold">Regístrate gratis</Link></p>

      {serverError && <div className="alert alert-danger d-flex gap-2" role="alert"><i className="bi bi-exclamation-circle" />{serverError}</div>}

      <form onSubmit={submit} noValidate>
        <div className="mb-3">
          <label htmlFor="email" className="form-label">Correo electrónico</label>
          <input id="email" type="email" autoComplete="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`}
            value={form.email} onChange={set('email')} placeholder="tu@correo.com" aria-describedby="email-error" />
          {errors.email && <div id="email-error" className="invalid-feedback">{errors.email}</div>}
        </div>
        <div className="mb-4">
          <label htmlFor="password" className="form-label">Contraseña</label>
          <div className="input-group has-validation">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              className={`form-control ${errors.password ? 'is-invalid' : ''}`} value={form.password} onChange={set('password')}
              aria-describedby="password-error" style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }} />
            <button type="button" className="input-group-text" onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}>
              <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
            </button>
            {errors.password && <div id="password-error" className="invalid-feedback">{errors.password}</div>}
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={busy}>
          {busy ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Ingresando…</> : 'Iniciar sesión'}
        </button>
      </form>

      {SHOW_DEMO && <div className="aq-demo-box mt-4">
        <div className="d-flex align-items-center gap-2 mb-2 fw-bold" style={{ color: '#8a5d00' }}>
          <i className="bi bi-stars" /> Cuentas de demostración
        </div>
        <p className="mb-2 text-muted">Disponibles solo si el servidor tiene activados los datos demo. Contraseña: <code>AulaQuiz2026</code></p>
        <div className="d-flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button key={a.email} type="button" className="btn btn-light btn-sm"
              onClick={() => setForm({ email: a.email, password: 'AulaQuiz2026' })}>
              {a.label}
            </button>
          ))}
        </div>
      </div>}
    </AuthShell>
  );
}
