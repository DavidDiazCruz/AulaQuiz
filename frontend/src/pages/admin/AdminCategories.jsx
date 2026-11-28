import { useState } from 'react';
import { categoryApi } from '../../api/services';
import { errorMessage, fieldErrors } from '../../api/client';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { CategoryBadge } from '../../components/ui/Badges';
import { ErrorState, Loading } from '../../components/ui/Feedback';
import ConfirmModal from '../../components/ui/ConfirmModal';

const ICONS = ['bi-book', 'bi-calculator', 'bi-flower1', 'bi-chat-quote', 'bi-hourglass-split', 'bi-globe-americas', 'bi-cpu', 'bi-translate', 'bi-lightbulb', 'bi-music-note-beamed', 'bi-palette', 'bi-trophy'];
const empty = { id: null, name: '', description: '', color: '#5B5BF0', icon: 'bi-book' };

export default function AdminCategories() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => categoryApi.list(), []);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErrors({ name: 'El nombre es obligatorio' }); return; }
    setSaving(true);
    setErrors({});
    const payload = { name: form.name.trim(), description: form.description, color: form.color, icon: form.icon };
    try {
      if (form.id) await categoryApi.update(form.id, payload); else await categoryApi.create(payload);
      toast.success(form.id ? 'Categoría actualizada' : 'Categoría creada');
      setForm(empty);
      reload();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await categoryApi.remove(toDelete.id);
      toast.success('Categoría eliminada');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToDelete(null);
    }
  };

  return (
    <>
      <div className="aq-page-header">
        <div><span className="aq-eyebrow">Administración</span><h1>Categorías</h1><p>Organiza las trivias por área de conocimiento.</p></div>
      </div>
      <div className="row g-4">
        <div className="col-lg-5">
          <form className="aq-card" onSubmit={save} noValidate>
            <div className="aq-card-header"><h2>{form.id ? 'Editar categoría' : 'Nueva categoría'}</h2></div>
            <div className="aq-card-body">
              <div className="mb-3">
                <label htmlFor="c-name" className="form-label">Nombre</label>
                <input id="c-name" className={`form-control ${errors.name ? 'is-invalid' : ''}`} maxLength={60} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                {errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>
              <div className="mb-3">
                <label htmlFor="c-desc" className="form-label">Descripción</label>
                <input id="c-desc" className="form-control" maxLength={255} value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="row g-3 mb-3">
                <div className="col-4">
                  <label htmlFor="c-color" className="form-label">Color</label>
                  <input id="c-color" type="color" className="form-control form-control-color w-100" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value.toUpperCase() }))} />
                </div>
                <div className="col-8">
                  <span className="form-label d-block">Icono</span>
                  <div className="d-flex flex-wrap gap-1" role="radiogroup" aria-label="Icono">
                    {ICONS.map((ic) => (
                      <button key={ic} type="button" role="radio" aria-checked={form.icon === ic} aria-label={ic}
                        className={`btn btn-sm ${form.icon === ic ? 'btn-primary' : 'btn-light'}`} onClick={() => setForm((f) => ({ ...f, icon: ic }))}>
                        <i className={`bi ${ic}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mb-3">Vista previa: <CategoryBadge category={{ name: form.name || 'Categoría', color: form.color, icon: form.icon }} /></div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm" />}{form.id ? 'Guardar' : 'Crear categoría'}</button>
                {form.id && <button type="button" className="btn btn-light" onClick={() => setForm(empty)}>Cancelar</button>}
              </div>
            </div>
          </form>
        </div>
        <div className="col-lg-7">
          <div className="aq-card">
            <div className="aq-card-header"><h2>Categorías existentes</h2></div>
            {loading && <Loading />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (
              <ul className="list-unstyled mb-0">
                {data.map((c) => (
                  <li key={c.id} className="d-flex align-items-center gap-3 px-4 py-3 border-bottom">
                    <CategoryBadge category={c} />
                    <span className="small text-muted flex-grow-1 text-truncate">{c.description}</span>
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={`Editar ${c.name}`} onClick={() => setForm({ ...c, description: c.description || '' })}><i className="bi bi-pencil" /></button>
                    <button type="button" className="btn btn-ghost btn-sm text-danger" aria-label={`Eliminar ${c.name}`} onClick={() => setToDelete(c)}><i className="bi bi-trash" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <ConfirmModal open={!!toDelete} title="¿Eliminar categoría?" icon="bi-trash" confirmLabel="Eliminar"
        message={`Las trivias de "${toDelete?.name}" quedarán sin categoría.`} onConfirm={remove} onCancel={() => setToDelete(null)} />
    </>
  );
}
