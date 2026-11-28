import { Link } from 'react-router-dom';
import { teacherApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/ui/StatCard';
import { CategoryBadge, DemoBadge, StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, SkeletonGrid } from '../../components/ui/Feedback';
import ActivityTable from '../../components/teacher/ActivityTable';
import { formatDate, formatPercent } from '../../utils/format';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => teacherApi.dashboard(), []);

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Panel docente</span>
          <h1>Hola, {user.fullName.split(' ')[0]} 👋</h1>
          <p>Este es el resumen de tus trivias y de la participación de tus estudiantes.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/docente/trivias" className="btn btn-outline-primary"><i className="bi bi-broadcast" /> Iniciar partida</Link>
          <Link to="/docente/trivias/nueva" className="btn btn-primary"><i className="bi bi-plus-lg" /> Nueva trivia</Link>
        </div>
      </div>

      {loading && <SkeletonGrid count={6} height={110} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="aq-fade-in">
          <div className="row g-3 mb-4 aq-stagger">
            <div className="col-6 col-xl-3"><StatCard icon="bi-collection" label="Trivias creadas" value={data.stats.totalTrivias} hint={`${data.stats.publishedTrivias} publicadas · ${data.stats.draftTrivias} borradores`} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-broadcast" tone="coral" label="Actividades finalizadas" value={data.stats.finishedSessions} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-people" tone="sky" label="Estudiantes alcanzados" value={data.stats.distinctStudents} hint={`${data.stats.totalParticipations} participaciones`} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-bullseye" tone="mint" label="Promedio de aciertos" value={formatPercent(data.stats.averagePercentage)} /></div>
          </div>

          <div className="row g-4">
            <div className="col-xl-5">
              <div className="aq-card h-100">
                <div className="aq-card-header">
                  <h2>Trivias recientes</h2>
                  <Link to="/docente/trivias" className="small fw-semibold">Ver todas</Link>
                </div>
                <div className="aq-card-body d-flex flex-column gap-2">
                  {data.recentTrivias.length === 0 ? (
                    <EmptyState icon="bi-lightbulb" title="Aún no tienes trivias" text="Crea tu primera trivia y publícala para compartirla con tus estudiantes."
                      action={<Link to="/docente/trivias/nueva" className="btn btn-primary">Crear trivia</Link>} />
                  ) : data.recentTrivias.map((t) => (
                    <Link key={t.id} to={`/docente/trivias/${t.id}`} className="aq-q-item text-reset">
                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <strong className="text-truncate">{t.title}</strong>
                          {t.demo && <DemoBadge />}
                        </div>
                        <div className="d-flex flex-wrap gap-2 align-items-center small text-muted">
                          <StatusBadge status={t.status} />
                          <CategoryBadge category={t.category} />
                          <span>{t.questionCount} preguntas · {formatDate(t.updatedAt)}</span>
                        </div>
                      </div>
                      <i className="bi bi-chevron-right text-muted align-self-center" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="col-xl-7">
              <div className="aq-card h-100">
                <div className="aq-card-header">
                  <h2>Actividad reciente</h2>
                  <Link to="/docente/actividad" className="small fw-semibold">Ver resultados</Link>
                </div>
                {data.recentActivity.length === 0 ? (
                  <EmptyState icon="bi-bar-chart" title="Sin actividad todavía" text="Cuando tus estudiantes respondan una trivia o juegues una partida grupal, los resultados aparecerán aquí." />
                ) : (
                  <ActivityTable sessions={data.recentActivity} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
