import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { resultApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import ResultsTable from '../../components/student/ResultsTable';
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback';

const FILTERS = [
  { value: 'ALL', label: 'Todas' },
  { value: 'INDIVIDUAL', label: 'Individuales' },
  { value: 'GROUP', label: 'Grupales' },
];

export default function History() {
  const { data, loading, error, reload } = useAsync(() => resultApi.mine(), []);
  const [filter, setFilter] = useState('ALL');
  const list = useMemo(() => (data || []).filter((r) => filter === 'ALL' || r.mode === filter), [data, filter]);

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Historial</span>
          <h1>Mis participaciones</h1>
          <p>Todos tus resultados guardados, con detalle pregunta por pregunta.</p>
        </div>
        <div className="aq-segment" role="tablist" aria-label="Filtrar historial">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" role="tab" aria-selected={filter === f.value}
              className={filter === f.value ? 'active' : ''} onClick={() => setFilter(f.value)}>{f.label}</button>
          ))}
        </div>
      </div>
      <div className="aq-card">
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && (list.length === 0
          ? <EmptyState icon="bi-clock-history" title="Sin participaciones" text="Cuando completes actividades aparecerán aquí."
              action={<Link to="/estudiante/actividades" className="btn btn-primary">Ver actividades</Link>} />
          : <ResultsTable results={list} />)}
      </div>
    </>
  );
}
