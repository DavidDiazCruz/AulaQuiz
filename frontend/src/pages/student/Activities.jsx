import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { playApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import JoinByCode from '../../components/student/JoinByCode';
import { CategoryBadge, DemoBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, SkeletonGrid } from '../../components/ui/Feedback';

export default function Activities() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => playApi.available(), []);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [starting, setStarting] = useState(null);

  const categories = useMemo(() => {
    const map = new Map();
    (data || []).forEach((t) => t.category && map.set(t.category.id, t.category));
    return [...map.values()];
  }, [data]);

  const list = useMemo(() => (data || [])
    .filter((t) => !category || String(t.category?.id) === category)
    .filter((t) => `${t.title} ${t.teacherName}`.toLowerCase().includes(search.trim().toLowerCase())), [data, category, search]);

  const start = async (trivia) => {
    setStarting(trivia.id);
    try {
      const attempt = await playApi.start(trivia.id);
      navigate(`/estudiante/jugar/${attempt.attemptId}`);
    } catch (err) {
      toast.error(errorMessage(err));
      setStarting(null);
    }
  };

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Actividades</span>
          <h1>Juega y aprende</h1>
          <p>Únete a una partida con el código de tu docente o resuelve una actividad a tu ritmo.</p>
        </div>
      </div>

      <div className="aq-card aq-card-body mb-4" style={{ background: 'linear-gradient(120deg, #fff 55%, var(--aq-primary-50))' }}>
        <div className="row align-items-center g-3">
          <div className="col-lg-5">
            <h2 className="h4 mb-1"><i className="bi bi-123 text-primary me-2" />Unirme con código</h2>
            <p className="text-muted mb-0">Sirve para partidas grupales en vivo y para trivias individuales.</p>
          </div>
          <div className="col-lg-7"><JoinByCode compact /></div>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between mb-3">
        <h2 className="h4 mb-0">Actividades disponibles</h2>
        <div className="d-flex flex-wrap gap-2">
          <select className="form-select" style={{ width: 'auto' }} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrar por categoría">
            <option value="">Todas las categorías</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="input-group" style={{ width: 240 }}>
            <span className="input-group-text"><i className="bi bi-search" /></span>
            <input className="form-control" placeholder="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar actividades" />
          </div>
        </div>
      </div>

      {loading && <SkeletonGrid count={6} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && list.length === 0 && (
        <div className="aq-card"><EmptyState icon="bi-controller" title="No hay actividades disponibles"
          text={data.length ? 'Ninguna actividad coincide con tu búsqueda.' : 'Cuando tus docentes publiquen trivias aparecerán aquí. También puedes unirte con un código.'} /></div>
      )}
      {list.length > 0 && (
        <div className="row g-3 aq-stagger">
          {list.map((t) => {
            const locked = t.completed && !t.allowRetries;
            return (
              <div className="col-md-6 col-xl-4" key={t.id}>
                <article className="aq-card hoverable aq-trivia-card">
                  <div className="aq-trivia-card-band" style={{ background: t.category?.color || 'var(--aq-primary)' }} />
                  <div className="aq-card-body">
                    <div className="d-flex flex-wrap gap-2">
                      <CategoryBadge category={t.category} />
                      {t.demo && <DemoBadge />}
                      {t.completed && <span className="aq-badge aq-badge-published"><i className="bi bi-check2" /> Completada</span>}
                    </div>
                    <h3 className="mt-2">{t.title}</h3>
                    {t.description && <p className="desc">{t.description}</p>}
                    <div className="aq-trivia-meta">
                      <span><i className="bi bi-question-circle" />{t.questionCount} preguntas</span>
                      <span><i className="bi bi-person" />{t.teacherName}</span>
                    </div>
                    <button type="button" className={`btn ${locked ? 'btn-light' : 'btn-primary'} mt-3`} disabled={locked || starting === t.id} onClick={() => start(t)}>
                      {starting === t.id ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <i className={`bi ${locked ? 'bi-lock' : 'bi-play-fill'}`} />}
                      {locked ? 'Sin reintentos' : t.completed ? 'Jugar de nuevo' : 'Comenzar'}
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
