import { useEffect, useState } from 'react';
import { adminApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DemoBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { ROLE_LABELS, formatDate, initials } from '../../utils/format';

const ROLES = [
  { value: '', label: 'Todos los roles' },
  { value: 'ROLE_TEACHER', label: 'Docentes' },
  { value: 'ROLE_STUDENT', label: 'Estudiantes' },
  { value: 'ROLE_ADMIN', label: 'Administradores' },
];

export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => { setQuery(search); setPage(0); }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data, loading, error, reload, setData } = useAsync(
    () => adminApi.users({ search: query, role: role || undefined, page, size: 10 }), [query, role, page]);

  const replaceUser = (updated) => setData((d) => ({ ...d, content: d.content.map((u) => (u.id === updated.id ? updated : u)) }));

  const confirm = async () => {
    setBusy(true);
    try {
      const updated = pending.type === 'role'
        ? await adminApi.changeRole(pending.user.id, pending.value)
        : await adminApi.changeStatus(pending.user.id, pending.value);
      replaceUser(updated);
      toast.success('Usuario actualizado');
      setPending(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Administración</span>
          <h1>Usuarios</h1>
          <p>Asigna roles de forma segura y activa o desactiva cuentas.</p>
        </div>
      </div>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <div className="input-group" style={{ maxWidth: 340 }}>
          <span className="input-group-text"><i className="bi bi-search" /></span>
          <input className="form-control" placeholder="Buscar por nombre o correo" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar usuarios" />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }} aria-label="Filtrar por rol">
          {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      <div className="aq-card">
        {loading && !data && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && (data.content.length === 0 ? <EmptyState icon="bi-people" title="Sin resultados" text="No hay usuarios que coincidan con la búsqueda." /> : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Registro</th><th className="text-end">Acciones</th></tr></thead>
                <tbody>
                  {data.content.map((u) => {
                    const self = u.id === me.id;
                    return (
                      <tr key={u.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="aq-avatar">{initials(u.fullName)}</span>
                            <div className="min-w-0">
                              <div className="fw-semibold d-flex gap-2 align-items-center">{u.fullName}{u.demo && <DemoBadge />}{self && <span className="aq-badge aq-badge-soft">Tú</span>}</div>
                              <div className="small text-muted">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <select className="form-select form-select-sm" style={{ width: 'auto' }} value={`ROLE_${u.role}`} disabled={self}
                            aria-label={`Rol de ${u.fullName}`}
                            onChange={(e) => setPending({ type: 'role', user: u, value: e.target.value })}>
                            <option value="ROLE_STUDENT">Estudiante</option>
                            <option value="ROLE_TEACHER">Docente</option>
                            <option value="ROLE_ADMIN">Administrador</option>
                          </select>
                        </td>
                        <td>{u.active ? <span className="aq-badge aq-badge-published">Activo</span> : <span className="aq-badge aq-badge-archived">Desactivado</span>}</td>
                        <td className="small text-muted">{formatDate(u.createdAt)}</td>
                        <td className="text-end">
                          <button type="button" className={`btn btn-sm ${u.active ? 'btn-outline-danger' : 'btn-outline-primary'}`} disabled={self}
                            onClick={() => setPending({ type: 'status', user: u, value: !u.active })}>
                            {u.active ? 'Desactivar' : 'Activar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="d-flex justify-content-between align-items-center p-3 border-top">
              <span className="small text-muted">{data.totalElements} usuarios · página {data.page + 1} de {Math.max(data.totalPages, 1)}</span>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-light btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><i className="bi bi-chevron-left" /> Anterior</button>
                <button type="button" className="btn btn-light btn-sm" disabled={page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Siguiente <i className="bi bi-chevron-right" /></button>
              </div>
            </div>
          </>
        ))}
      </div>
      <ConfirmModal open={!!pending} busy={busy} tone={pending?.type === 'status' && !pending.value ? 'danger' : 'primary'}
        icon={pending?.type === 'role' ? 'bi-person-gear' : 'bi-person-lock'}
        title={pending?.type === 'role' ? 'Cambiar rol' : pending?.value ? 'Activar cuenta' : 'Desactivar cuenta'}
        message={pending?.type === 'role'
          ? `${pending.user.fullName} pasará a ser ${ROLE_LABELS[pending.value.replace('ROLE_', '')]}. El cambio aplica de inmediato.`
          : pending?.value ? `${pending?.user.fullName} podrá volver a iniciar sesión.` : `${pending?.user.fullName} no podrá iniciar sesión hasta que reactives la cuenta.`}
        confirmLabel="Confirmar" onConfirm={confirm} onCancel={() => setPending(null)} />
    </>
  );
}
