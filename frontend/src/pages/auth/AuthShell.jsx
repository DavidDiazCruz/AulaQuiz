import Brand from '../../components/ui/Brand';

export default function AuthShell({ children, title, text }) {
  return (
    <div className="aq-auth">
      <aside className="aq-auth-aside">
        <span className="blob" style={{ width: 420, height: 420, right: -140, top: -120, background: 'rgba(123,107,255,0.45)' }} />
        <span className="blob" style={{ width: 260, height: 260, left: -80, bottom: -60, background: 'rgba(255,197,61,0.35)' }} />
        <div className="position-relative"><Brand onDark /></div>
        <div className="position-relative">
          <h2 className="mb-3">{title}</h2>
          <p className="fs-5">{text}</p>
        </div>
        <div className="position-relative d-flex gap-4 small opacity-75">
          <span><i className="bi bi-shield-lock me-1" /> Contraseñas cifradas</span>
          <span><i className="bi bi-lightning-charge me-1" /> Resultados al instante</span>
        </div>
      </aside>
      <main className="aq-auth-main">
        <div className="aq-auth-form aq-fade-in">
          <div className="d-lg-none mb-4"><Brand /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
