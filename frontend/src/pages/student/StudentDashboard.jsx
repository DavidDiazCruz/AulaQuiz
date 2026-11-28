import { Link } from 'react-router-dom';
import { playApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/ui/StatCard';
import JoinByCode from '../../components/student/JoinByCode';
import ResultsTable from '../../components/student/ResultsTable';
import { EmptyState, ErrorState, SkeletonGrid } from '../../components/ui/Feedback';
import { formatNumber, formatPercent } from '../../utils/format';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => playApi.dashboard(), []);

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Panel del estudiante</span>
          <h1>¡Hola, {user.fullName.split(' ')[0]}! 🎯</h1>
          <p>Sigue tu progreso y entra a nuevas actividades.</p>
        </div>
        <Link to="/estudiante/actividades" className="btn btn-primary"><i className="bi bi-controller" /> Ver actividades</Link>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="aq-card aq-card-body h-100" style={{ background: 'var(--aq-primary-700)', color: '#fff', border: 0 }}>
            <h2 className="h4 text-white mb-1">¿Tu docente compartió un código?</h2>
            <p className="opacity-75 mb-3">Escríbelo aquí para entrar a la partida o actividad.</p>
            <JoinByCode compact />
          </div>
        </div>
        <div className="col-lg-5">
          {data && (
            <div className="aq-card aq-card-body h-100 d-flex flex-column justify-content-center">
              <div className="small text-muted fw-semibold">Actividades publicadas</div>
              <div className="aq-stat-value">{data.stats.availableActivities}</div>
              <Link to="/estudiante/actividades" className="small fw-semibold mt-1">Explorar catálogo <i className="bi bi-arrow-right" /></Link>
            </div>
          )}
        </div>
      </div>

      {loading && <SkeletonGrid count={4} height={110} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="aq-fade-in">
          <div className="row g-3 mb-4 aq-stagger">
            <div className="col-6 col-xl-3"><StatCard icon="bi-check2-square" label="Actividades completadas" value={data.stats.completedActivities} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-bullseye" tone="mint" label="Promedio de aciertos" value={formatPercent(data.stats.averagePercentage)} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-trophy" tone="accent" label="Mejor puntaje" value={formatNumber(data.stats.bestScore)} /></div>
            <div className="col-6 col-xl-3"><StatCard icon="bi-stars" tone="coral" label="Puntos acumulados" value={formatNumber(data.stats.totalPoints)} /></div>
          </div>
          <div className="aq-card">
            <div className="aq-card-header">
              <h2>Resultados recientes</h2>
              <Link to="/estudiante/historial" className="small fw-semibold">Ver historial</Link>
            </div>
            {data.recentResults.length === 0
              ? <EmptyState icon="bi-rocket-takeoff" title="Aún no has participado" text="Completa tu primera actividad y aquí verás tus puntajes."
                  action={<Link to="/estudiante/actividades" className="btn btn-primary">Empezar ahora</Link>} />
              : <ResultsTable results={data.recentResults} />}
          </div>
        </div>
      )}
    </>
  );
}
