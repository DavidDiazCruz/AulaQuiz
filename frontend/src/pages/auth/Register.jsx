import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from './AuthShell';
import { homeFor, useAuth } from '../../context/AuthContext';
import { errorMessage, fieldErrors } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirm: '',
    role: params.get('perfil') === 'docente' ? 'TEACHER' : 'STUDENT',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 3) e.fullName = 'Escribe tu nombre completo (mínimo 3 caracteres)';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Ingresa un correo válido';
    if (!PASSWORD_RE.test(form.password)) e.password = 'Mínimo 8 caracteres, con letras y números';
    if (form.confirm !== form.password) e.confirm = 'Las contraseñas no coinciden';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const user = await register({
        fullName: form.fullName.trim(), email: form.email.trim(), password: form.password, role: form.role,
      });
      toast.success(`¡Bienvenido a AulaQuiz, ${user.fullName.split(' ')[0]}!`);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setServerError(errorMessage(err, 'No fue posible crear la cuenta'));
    } finally {
      setBusy(false);
    }
  };

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const strength = [/.{8,}/, /[A-Za-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(form.password)).length;

  const field = (id, label, type, autoComplete, placeholder) => (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <input id={id} type={type} autoComplete={autoComplete} placeholder={placeholder}
        className={`form-control ${errors[id] ? 'is-invalid' : ''}`} value={form[id]} onChange={set(id)}
        aria-describedby={`${id}-error`} />
      {errors[id] && <div id={`${id}-error`} className="invalid-feedback">{errors[id]}</div>}
    </div>
  );

  return (
    <AuthShell title="Únete a la comunidad de AulaQuiz" text="Crea trivias para tus clases o participa en las actividades de tu docente.">
      <h1 className="mb-1">Crear cuenta</h1>
      <p className="text-muted mb-4">¿Ya tienes cuenta? <Link to="/login" className="fw-semibold">Inicia sesión</Link></p>

      {serverError && <div className="alert alert-danger d-flex gap-2" role="alert"><i className="bi bi-exclamation-circle" />{serverError}</div>}

      <form onSubmit={submit} noValidate>
        <fieldset className="mb-3">
          <legend className="form-label">¿Cómo usarás AulaQuiz?</legend>
          <div className="aq-role-picker">
            {[
              { value: 'STUDENT', icon: 'bi-backpack', title: 'Estudiante', text: 'Participo en trivias' },
              { value: 'TEACHER', icon: 'bi-easel2', title: 'Docente', text: 'Creo y dirijo trivias' },
            ].map((opt) => (
              <label key={opt.value} className={`aq-role-option ${form.role === opt.value ? 'checked' : ''}`}>
                <input type="radio" name="role" value={opt.value} checked={form.role === opt.value} onChange={set('role')} />
                <i className={`bi ${opt.icon}`} />
                <strong>{opt.title}</strong>
                <small>{opt.text}</small>
              </label>
            ))}
          </div>
        </fieldset>
        {field('fullName', 'Nombre completo', 'text', 'name', 'Ej. Laura Gómez')}
        {field('email', 'Correo electrónico', 'email', 'email', 'tu@correo.com')}
        <div className="mb-3">
          <label htmlFor="password" className="form-label">Contraseña</label>
          <input id="password" type="password" autoComplete="new-password"
            className={`form-control ${errors.password ? 'is-invalid' : ''}`} value={form.password} onChange={set('password')}
            aria-describedby="password-help" />
          <div className="progress mt-2" style={{ height: 6 }} aria-hidden="true">
            <div className="progress-bar" style={{ width: `${strength * 25}%` }} />
          </div>
          <div id="password-help" className={errors.password ? 'invalid-feedback d-block' : 'form-text'}>
            {errors.password || 'Mínimo 8 caracteres, con letras y números.'}
          </div>
        </div>
        {field('confirm', 'Confirmar contraseña', 'password', 'new-password')}
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-2" disabled={busy}>
          {busy ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Creando cuenta…</> : 'Crear mi cuenta'}
        </button>
        <p className="small text-muted mt-3 mb-0 text-center">
          Las cuentas de administrador solo las asigna un administrador de la plataforma.
        </p>
      </form>
    </AuthShell>
  );
}
