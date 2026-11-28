import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { categoryApi, triviaApi } from '../../api/services';
import { errorMessage, fieldErrors } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useTriviaActions } from '../../hooks/useTriviaActions';
import { CategoryBadge, DemoBadge, StatusBadge } from '../../components/ui/Badges';
import { ErrorState, Loading, EmptyState } from '../../components/ui/Feedback';
import ConfirmModal from '../../components/ui/ConfirmModal';
import QuestionForm from '../../components/teacher/QuestionForm';
import { TYPE_LABELS } from '../../utils/format';

const emptyDetails = { title: '', description: '', categoryId: '', allowRetries: true };

export default function TriviaEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();

  const [trivia, setTrivia] = useState(null);
  const [details, setDetails] = useState(emptyDetails);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [savingDetails, setSavingDetails] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | question
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const applyTrivia = (t) => {
    setTrivia(t);
    setDetails({ title: t.title, description: t.description || '', categoryId: t.category?.id ?? '', allowRetries: t.allowRetries });
  };
  const actions = useTriviaActions((result) => { if (result?.id) applyTrivia(result); });

  const load = () => {
    setLoading(true);
    setLoadError('');
    triviaApi.get(id).then(applyTrivia).catch((err) => setLoadError(errorMessage(err))).finally(() => setLoading(false));
  };

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => setCategories([]));
  }, []);
  useEffect(() => {
    if (isNew) { setTrivia(null); setDetails(emptyDetails); setLoading(false); return; }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const saveDetails = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (details.title.trim().length < 3) e.title = 'El título debe tener al menos 3 caracteres';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSavingDetails(true);
    const payload = {
      title: details.title.trim(),
      description: details.description.trim(),
      categoryId: details.categoryId === '' ? null : Number(details.categoryId),
      allowRetries: details.allowRetries,
    };
    try {
      if (isNew) {
        const created = await triviaApi.create(payload);
        toast.success('Trivia creada. Ahora agrega tus preguntas.');
        navigate(`/docente/trivias/${created.id}`, { replace: true });
      } else {
        applyTrivia(await triviaApi.update(id, payload));
        toast.success('Datos de la trivia guardados');
      }
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setSavingDetails(false);
    }
  };

  const saveQuestion = async (payload) => {
    if (editing === 'new') {
      await triviaApi.addQuestion(id, payload);
      toast.success('Pregunta agregada');
    } else {
      await triviaApi.updateQuestion(id, editing.id, payload);
      toast.success('Pregunta actualizada');
    }
    setEditing(null);
    applyTrivia(await triviaApi.get(id));
  };

  const deleteQuestion = async () => {
    setDeleting(true);
    try {
      await triviaApi.removeQuestion(id, toDelete.id);
      toast.success('Pregunta eliminada');
      applyTrivia(await triviaApi.get(id));
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const move = async (index, delta) => {
    const ids = trivia.questions.map((q) => q.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      applyTrivia(await triviaApi.reorder(id, ids));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading) return <Loading label="Cargando trivia…" />;
  if (loadError) return <ErrorState message={loadError} onRetry={load} />;

  const questions = trivia?.questions || [];
  const totalSeconds = questions.reduce((s, q) => s + q.timeLimitSeconds, 0);

  return (
    <>
      <div className="aq-page-header">
        <div>
          <Link to="/docente/trivias" className="small fw-semibold"><i className="bi bi-arrow-left" /> Mis trivias</Link>
          <h1 className="mt-1">{isNew ? 'Nueva trivia' : trivia.title}</h1>
          {!isNew && (
            <div className="d-flex flex-wrap gap-2 mt-2 align-items-center">
              <StatusBadge status={trivia.status} />
              <CategoryBadge category={trivia.category} />
              {trivia.demo && <DemoBadge />}
            </div>
          )}
        </div>
        {!isNew && (
          <div className="d-flex flex-wrap gap-2">
            {trivia.status !== 'PUBLISHED' ? (
              <button type="button" className="btn btn-success" onClick={() => actions.publish(trivia.id)} disabled={actions.busy}>
                <i className="bi bi-send" /> Publicar
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-light" onClick={() => actions.toDraft(trivia.id)} disabled={actions.busy}>
                  <i className="bi bi-pencil-square" /> Pasar a borrador
                </button>
                <button type="button" className="btn btn-primary" onClick={() => actions.launch(trivia.id)} disabled={actions.busy}>
                  <i className="bi bi-broadcast" /> Jugar en vivo
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <form className="aq-card mb-4" onSubmit={saveDetails} noValidate>
            <div className="aq-card-header"><h2>Datos generales</h2></div>
            <div className="aq-card-body">
              <div className="mb-3">
                <label htmlFor="t-title" className="form-label">Título</label>
                <input id="t-title" className={`form-control ${errors.title ? 'is-invalid' : ''}`} maxLength={150} value={details.title}
                  onChange={(e) => setDetails((d) => ({ ...d, title: e.target.value }))} placeholder="Ej. Repaso de fracciones" autoFocus={isNew} />
                {errors.title && <div className="invalid-feedback">{errors.title}</div>}
              </div>
              <div className="mb-3">
                <label htmlFor="t-desc" className="form-label">Descripción</label>
                <textarea id="t-desc" rows={3} className="form-control" maxLength={2000} value={details.description}
                  onChange={(e) => setDetails((d) => ({ ...d, description: e.target.value }))} placeholder="¿De qué trata esta trivia?" />
              </div>
              <div className="mb-3">
                <label htmlFor="t-cat" className="form-label">Categoría</label>
                <select id="t-cat" className="form-select" value={details.categoryId}
                  onChange={(e) => setDetails((d) => ({ ...d, categoryId: e.target.value }))}>
                  <option value="">Sin categoría</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-check form-switch mb-3">
                <input className="form-check-input" type="checkbox" role="switch" id="t-retries" checked={details.allowRetries}
                  onChange={(e) => setDetails((d) => ({ ...d, allowRetries: e.target.checked }))} />
                <label className="form-check-label" htmlFor="t-retries">Permitir reintentos en modo individual</label>
              </div>
              <button type="submit" className="btn btn-primary w-100" disabled={savingDetails}>
                {savingDetails && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                {isNew ? 'Crear y agregar preguntas' : 'Guardar datos'}
              </button>
            </div>
          </form>

          {!isNew && (
            <div className="aq-card aq-card-body">
              <h2 className="h6 mb-3">Resumen</h2>
              <ul className="list-unstyled d-grid gap-2 mb-3 small">
                <li className="d-flex justify-content-between"><span className="text-muted">Preguntas</span><strong>{questions.length}</strong></li>
                <li className="d-flex justify-content-between"><span className="text-muted">Duración máxima</span><strong>{Math.ceil(totalSeconds / 60)} min</strong></li>
                <li className="d-flex justify-content-between"><span className="text-muted">Reintentos</span><strong>{trivia.allowRetries ? 'Permitidos' : 'No'}</strong></li>
              </ul>
              {trivia.status === 'PUBLISHED' ? (
                <div className="alert alert-info mb-0">
                  <div className="small mb-1">Código para modo individual</div>
                  <span className="aq-code fs-5">{trivia.accessCode}</span>
                </div>
              ) : (
                <div className="alert alert-warning mb-0 small">
                  {trivia.status === 'ARCHIVED' ? 'Archivada: los estudiantes no pueden verla.' : 'Borrador: los estudiantes aún no pueden verla. Publícala cuando esté lista.'}
                </div>
              )}
              {trivia.status !== 'ARCHIVED' && (
                <button type="button" className="btn btn-link btn-sm text-muted px-0 mt-2" onClick={() => actions.archive(trivia.id)}>
                  <i className="bi bi-archive" /> Archivar trivia
                </button>
              )}
            </div>
          )}
        </div>

        <div className="col-lg-8 order-lg-1">
          <div className="aq-card">
            <div className="aq-card-header">
              <h2>Preguntas {questions.length > 0 && <span className="text-muted fw-normal">({questions.length})</span>}</h2>
              {!isNew && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
                  <i className="bi bi-plus-lg" /> Agregar pregunta
                </button>
              )}
            </div>
            <div className="aq-card-body">
              {isNew ? (
                <EmptyState icon="bi-pencil-square" title="Primero, los datos generales" text="Escribe el título de tu trivia y créala. Luego podrás agregar las preguntas." />
              ) : questions.length === 0 ? (
                <EmptyState icon="bi-patch-question" title="Sin preguntas todavía" text="Agrega preguntas de selección múltiple o verdadero/falso. Necesitas al menos una para publicar."
                  action={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}><i className="bi bi-plus-lg" /> Agregar la primera</button>} />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {questions.map((q, i) => (
                    <div className="aq-q-item" key={q.id}>
                      <div className="aq-q-num">{i + 1}</div>
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-semibold">{q.text}</div>
                        <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
                          <span><i className="bi bi-ui-radios-grid me-1" />{TYPE_LABELS[q.type]}</span>
                          <span><i className="bi bi-stopwatch me-1" />{q.timeLimitSeconds} s</span>
                          <span><i className="bi bi-star me-1" />{q.points} pts</span>
                          {q.imageUrl && <span><i className="bi bi-image me-1" />Imagen</span>}
                          {q.videoUrl && <span><i className="bi bi-play-btn me-1" />Video</span>}
                          {q.resourceUrl && <span><i className="bi bi-link-45deg me-1" />Recurso</span>}
                        </div>
                        <div className="aq-q-options">
                          {q.options.map((o) => <span key={o.id} className={o.correct ? 'ok' : ''}>{o.correct && <i className="bi bi-check-lg me-1" />}{o.text}</span>)}
                        </div>
                      </div>
                      <div className="d-flex flex-column flex-sm-row gap-1 align-items-start">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir pregunta"><i className="bi bi-arrow-up" /></button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label="Bajar pregunta"><i className="bi bi-arrow-down" /></button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(q)} aria-label="Editar pregunta"><i className="bi bi-pencil" /></button>
                        <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => setToDelete(q)} aria-label="Eliminar pregunta"><i className="bi bi-trash" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <QuestionForm initial={editing === 'new' ? null : editing} onSave={saveQuestion} onClose={() => setEditing(null)} />
      )}
      <ConfirmModal open={!!toDelete} busy={deleting} title="¿Eliminar esta pregunta?"
        message={`"${toDelete?.text}" se eliminará de la trivia.`} confirmLabel="Eliminar" icon="bi-trash"
        onConfirm={deleteQuestion} onCancel={() => setToDelete(null)} />
    </>
  );
}
