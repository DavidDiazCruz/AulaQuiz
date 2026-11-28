import { Link } from 'react-router-dom';
import { adminApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import StatCard from '../../components/ui/StatCard';
import { ErrorState, SkeletonGrid } from '../../components/ui/Feedback';
import { formatPercent } from '../../utils/format';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => adminApi.stats(), []);
  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Administración</span>
          <h1>Resumen de la plataforma</h1>
          <p>Supervisa usuarios, contenido y participación en AulaQuiz.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/usuarios" className="btn btn-primary"><i className="bi bi-people" /> Gestionar usuarios</Link>
          <Link to="/admin/categorias" className="btn btn-outline-primary"><i className="bi bi-tags" /> Categorías</Link>
        </div>
      </div>
      {loading && <SkeletonGrid count={6} height={110} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="row g-3 aq-stagger">
          <div className="col-6 col-xl-3"><StatCard icon="bi-people" label="Usuarios registrados" value={data.totalUsers} hint={`${data.admins} administradores`} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-easel2" tone="sky" label="Docentes" value={data.teachers} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-backpack" tone="accent" label="Estudiantes" value={data.students} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-collection" tone="coral" label="Trivias" value={data.totalTrivias} hint={`${data.publishedTrivias} publicadas`} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-broadcast" tone="coral" label="Partidas grupales" value={data.groupSessions} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-person-workspace" tone="sky" label="Intentos individuales" value={data.individualSessions} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-clipboard-data" tone="mint" label="Resultados guardados" value={data.totalResults} /></div>
          <div className="col-6 col-xl-3"><StatCard icon="bi-bullseye" tone="mint" label="Promedio global de aciertos" value={formatPercent(data.averagePercentage)} /></div>
        </div>
      )}
    </>
  );
}
