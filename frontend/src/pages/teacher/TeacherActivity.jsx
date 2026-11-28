import { useMemo, useState } from 'react';
import { teacherApi } from '../../api/services';
import { useAsync } from '../../hooks/useAsync';
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback';
import ActivityTable from '../../components/teacher/ActivityTable';

const FILTERS = [
  { value: 'ALL', label: 'Todas' },
  { value: 'GROUP', label: 'Grupales' },
  { value: 'INDIVIDUAL', label: 'Individuales' },
];

export default function TeacherActivity() {
  const { data, loading, error, reload } = useAsync(() => teacherApi.activity(), []);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => (data || [])
    .filter((s) => filter === 'ALL' || s.mode === filter)
    .filter((s) => `${s.triviaTitle} ${s.hostName}`.toLowerCase().includes(search.trim().toLowerCase())), [data, filter, search]);

  return (
    <>
      <div className="aq-page-header">
        <div>
          <span className="aq-eyebrow">Resultados</span>
          <h1>Actividades anteriores</h1>
          <p>Partidas grupales e intentos individuales realizados sobre tus trivias.</p>
        </div>
      </div>
      <div className="d-flex flex-wrap gap-3 align-items-center mb-3">
        <div className="aq-segment" role="tablist" aria-label="Filtrar por modalidad">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" role="tab" aria-selected={filter === f.value}
              className={filter === f.value ? 'active' : ''} onClick={() => setFilter(f.value)}>{f.label}</button>
          ))}
        </div>
        <div className="input-group" style={{ maxWidth: 320 }}>
          <span className="input-group-text"><i className="bi bi-search" /></span>
          <input className="form-control" placeholder="Buscar por trivia o estudiante" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Buscar actividades" />
        </div>
      </div>
      <div className="aq-card">
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && (filtered.length === 0
          ? <EmptyState icon="bi-bar-chart" title="No hay actividades para mostrar" text="Publica una trivia o inicia una partida grupal para empezar a recopilar resultados." />
          : <ActivityTable sessions={filtered} />)}
      </div>
    </>
  );
}
