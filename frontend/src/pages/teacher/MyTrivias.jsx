import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { triviaApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import { useTriviaActions } from '../../hooks/useTriviaActions';
import { CategoryBadge, DemoBadge, StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, SkeletonGrid } from '../../components/ui/Feedback';
import ActionMenu from '../../components/ui/ActionMenu';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { formatDate } from '../../utils/format';

const FILTERS = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PUBLISHED', label: 'Publicadas' },
  { value: 'DRAFT', label: 'Borradores' },
  { value: 'ARCHIVED', label: 'Archivadas' },
];

export default function MyTrivias() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => triviaApi.mine(), []);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const actions = useTriviaActions(() => reload());

  const list = useMemo(() => (data || [])
    .filter((t) => filter === 'ALL' || t.status === filter)
    .filter((t) => t.title.toLowerCase().includes(search.trim().toLowerCase())), [data, filter, search]);

  const confirmDelete = async () => {
    await actions.remove(toDelete.id);
    setToDelete(null);
  };

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Gestión</span>
          <h1>Mis trivias</h1>
          <p>Crea, edita, publica y lanza tus cuestionarios.</p>
        </div>
        <Link to="/docente/trivias/nueva" className="btn btn-primary"><i className="bi bi-plus-lg" /> Nueva trivia</Link>
      </div>

      <div className="d-flex flex-wrap gap-3 align-items-center mb-4">
        <div className="aq-segment" role="tablist" aria-label="Filtrar por estado">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" role="tab" aria-selected={filter === f.value}
              className={filter === f.value ? 'active' : ''} onClick={() => setFilter(f.value)}>
              {f.label}
              {data && f.value !== 'ALL' && <span className="ms-1 opacity-75">({data.filter((t) => t.status === f.value).length})</span>}
            </button>
          ))}
        </div>
        <div className="input-group" style={{ maxWidth: 300 }}>
          <span className="input-group-text"><i className="bi bi-search" /></span>
          <input className="form-control" placeholder="Buscar por título" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Buscar trivias" />
        </div>
      </div>

      {loading && <SkeletonGrid count={6} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && list.length === 0 && (
        <div className="aq-card">
          <EmptyState icon="bi-collection" title={data.length ? 'No hay trivias con ese filtro' : 'Todavía no has creado trivias'}
            text={data.length ? 'Prueba con otro estado o término de búsqueda.' : 'Empieza con un título y agrega tus preguntas. Podrás publicarla cuando esté lista.'}
            action={!data.length && <Link to="/docente/trivias/nueva" className="btn btn-primary">Crear mi primera trivia</Link>} />
        </div>
      )}
      {list.length > 0 && (
        <div className="row g-3 aq-stagger">
          {list.map((t) => (
            <div className="col-md-6 col-xl-4" key={t.id}>
              <article className="aq-card hoverable aq-trivia-card">
                <div className="aq-trivia-card-band" style={{ background: t.category?.color || 'var(--aq-border-strong)' }} />
                <div className="aq-card-body">
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div className="d-flex flex-wrap gap-2">
                      <StatusBadge status={t.status} />
                      {t.demo && <DemoBadge />}
                    </div>
                    <ActionMenu items={[
                      { label: 'Editar', icon: 'bi-pencil', onClick: () => navigate(`/docente/trivias/${t.id}`) },
                      t.status !== 'PUBLISHED' && { label: 'Publicar', icon: 'bi-send', onClick: () => actions.publish(t.id) },
                      t.status === 'PUBLISHED' && { label: 'Pasar a borrador', icon: 'bi-pencil-square', onClick: () => actions.toDraft(t.id) },
                      t.status !== 'ARCHIVED' && { label: 'Archivar', icon: 'bi-archive', onClick: () => actions.archive(t.id) },
                      { label: 'Eliminar', icon: 'bi-trash', danger: true, onClick: () => setToDelete(t) },
                    ]} />
                  </div>
                  <h3 className="mt-2"><Link to={`/docente/trivias/${t.id}`} className="text-reset">{t.title}</Link></h3>
                  {t.description && <p className="desc">{t.description}</p>}
                  <div><CategoryBadge category={t.category} /></div>
                  <div className="aq-trivia-meta">
                    <span><i className="bi bi-question-circle" />{t.questionCount} preguntas</span>
                    {t.accessCode && t.status === 'PUBLISHED' && <span><i className="bi bi-key" /><span className="aq-code">{t.accessCode}</span></span>}
                    <span><i className="bi bi-clock" />{formatDate(t.updatedAt)}</span>
                  </div>
                  <div className="d-flex gap-2 mt-3">
                    <Link to={`/docente/trivias/${t.id}`} className="btn btn-outline-primary btn-sm flex-fill"><i className="bi bi-pencil" /> Editar</Link>
                    <button type="button" className="btn btn-primary btn-sm flex-fill" disabled={t.status !== 'PUBLISHED' || actions.busy}
                      title={t.status !== 'PUBLISHED' ? 'Publica la trivia para jugarla en vivo' : undefined}
                      onClick={() => actions.launch(t.id)}>
                      <i className="bi bi-broadcast" /> Jugar en vivo
                    </button>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal open={!!toDelete} busy={actions.busy} title="¿Eliminar esta trivia?"
        message={`"${toDelete?.title}" y todas sus preguntas se eliminarán definitivamente. Si ya tiene resultados, podrás archivarla en su lugar.`}
        confirmLabel="Eliminar" icon="bi-trash" onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </>
  );
}
