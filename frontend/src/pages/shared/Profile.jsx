import { useState } from 'react';
import { authApi } from '../../api/services';
import { errorMessage, fieldErrors } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DemoBadge } from '../../components/ui/Badges';
import { ROLE_LABELS, formatDate, initials } from '../../utils/format';

const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.fullName);
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwdErrors, setPwdErrors] = useState({});
  const [savingPwd, setSavingPwd] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 3) { setNameError('Mínimo 3 caracteres'); return; }
    setSavingName(true);
    setNameError('');
    try {
      setUser(await authApi.updateProfile({ fullName: name.trim() }));
      toast.success('Perfil actualizado');
    } catch (err) {
      setNameError(fieldErrors(err).fullName || errorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!pwd.currentPassword) errs.currentPassword = 'Ingresa tu contraseña actual';
    if (!PASSWORD_RE.test(pwd.newPassword)) errs.newPassword = 'Mínimo 8 caracteres, con letras y números';
    if (pwd.confirm !== pwd.newPassword) errs.confirm = 'Las contraseñas no coinciden';
    setPwdErrors(errs);
    if (Object.keys(errs).length) return;
    setSavingPwd(true);
    try {
      await authApi.changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      setPwd({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Contraseña actualizada');
    } catch (err) {
      setPwdErrors({ ...fieldErrors(err), form: errorMessage(err) });
    } finally {
      setSavingPwd(false);
    }
  };

  const pwdField = (key, label, autoComplete) => (
    <div className="mb-3">
      <label htmlFor={`p-${key}`} className="form-label">{label}</label>
      <input id={`p-${key}`} type="password" autoComplete={autoComplete} className={`form-control ${pwdErrors[key] ? 'is-invalid' : ''}`}
        value={pwd[key]} onChange={(e) => setPwd((p) => ({ ...p, [key]: e.target.value }))} />
      {pwdErrors[key] && <div className="invalid-feedback">{pwdErrors[key]}</div>}
    </div>
  );

  return (
    <>
      <div className="aq-page-header">
        <div><span className="aq-eyebrow">Cuenta</span><h1>Mi perfil</h1></div>
      </div>
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="aq-card aq-card-body text-center">
            <div className="aq-avatar lg mx-auto mb-3">{initials(user.fullName)}</div>
            <h2 className="h5 mb-1">{user.fullName}</h2>
            <p className="text-muted mb-2">{user.email}</p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <span className="aq-badge aq-badge-finished">{ROLE_LABELS[user.role]}</span>
              {user.demo && <DemoBadge />}
            </div>
            <p className="small text-muted mt-3 mb-0">Miembro desde {formatDate(user.createdAt)}</p>
          </div>
        </div>
        <div className="col-lg-8 d-flex flex-column gap-4">
          <form className="aq-card" onSubmit={saveName} noValidate>
            <div className="aq-card-header"><h2>Información personal</h2></div>
            <div className="aq-card-body">
              <div className="mb-3">
                <label htmlFor="p-name" className="form-label">Nombre completo</label>
                <input id="p-name" className={`form-control ${nameError ? 'is-invalid' : ''}`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
                {nameError && <div className="invalid-feedback">{nameError}</div>}
              </div>
              <div className="mb-3">
                <label htmlFor="p-email" className="form-label">Correo electrónico</label>
                <input id="p-email" className="form-control" value={user.email} disabled readOnly />
                <div className="form-text">El correo identifica tu cuenta y no se puede cambiar.</div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingName || name.trim() === user.fullName}>
                {savingName && <span className="spinner-border spinner-border-sm" aria-hidden="true" />} Guardar cambios
              </button>
            </div>
          </form>
          <form className="aq-card" onSubmit={savePassword} noValidate>
            <div className="aq-card-header"><h2>Cambiar contraseña</h2></div>
            <div className="aq-card-body">
              {pwdErrors.form && <div className="alert alert-danger">{pwdErrors.form}</div>}
              {pwdField('currentPassword', 'Contraseña actual', 'current-password')}
              <div className="row g-3">
                <div className="col-md-6">{pwdField('newPassword', 'Nueva contraseña', 'new-password')}</div>
                <div className="col-md-6">{pwdField('confirm', 'Confirmar nueva contraseña', 'new-password')}</div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingPwd}>
                {savingPwd && <span className="spinner-border spinner-border-sm" aria-hidden="true" />} Actualizar contraseña
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
