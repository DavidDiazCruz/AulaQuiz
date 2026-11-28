import Brand from '../ui/Brand';

export default function StageTop({ children, connected }) {
  return (
    <header className="aq-stage-top">
      <Brand onDark to="/" />
      <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
        {connected !== undefined && (
          <span className="aq-chip" title={connected ? 'Conectado en tiempo real' : 'Reconectando…'}>
            <i className={`bi ${connected ? 'bi-wifi text-success' : 'bi-wifi-off text-warning'}`} />
            <span className="d-none d-sm-inline">{connected ? 'En vivo' : 'Reconectando…'}</span>
          </span>
        )}
        {children}
      </div>
    </header>
  );
}
