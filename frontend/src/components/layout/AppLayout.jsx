import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Brand from '../ui/Brand';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, initials } from '../../utils/format';
import { DemoBadge } from '../ui/Badges';

const NAV = {
  TEACHER: [
    { to: '/docente', icon: 'bi-grid-1x2', label: 'Panel', end: true },
    { to: '/docente/trivias', icon: 'bi-collection', label: 'Mis trivias' },
    { to: '/docente/trivias/nueva', icon: 'bi-plus-square', label: 'Nueva trivia' },
    { to: '/docente/actividad', icon: 'bi-bar-chart-line', label: 'Resultados' },
  ],
  STUDENT: [
    { to: '/estudiante', icon: 'bi-grid-1x2', label: 'Panel', end: true },
    { to: '/estudiante/actividades', icon: 'bi-controller', label: 'Actividades' },
    { to: '/estudiante/historial', icon: 'bi-clock-history', label: 'Mi historial' },
  ],
  ADMIN: [
    { to: '/admin', icon: 'bi-speedometer2', label: 'Resumen', end: true },
    { to: '/admin/usuarios', icon: 'bi-people', label: 'Usuarios' },
    { to: '/admin/categorias', icon: 'bi-tags', label: 'Categorías' },
    { to: '/docente/trivias', icon: 'bi-collection', label: 'Mis trivias' },
  ],
};

const CTA = {
  TEACHER: { title: '¿Listo para jugar?', text: 'Lanza una partida grupal desde cualquiera de tus trivias publicadas.', to: '/docente/trivias', label: 'Ver mis trivias' },
  STUDENT: { title: '¿Tienes un código?', text: 'Únete a la partida de tu docente en segundos.', to: '/estudiante/actividades#unirse', label: 'Unirme ahora' },
  ADMIN: null,
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname]);
  useEffect(() => {
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const items = NAV[user.role] || [];
  const cta = CTA[user.role];

  return (
    <div className="aq-app">
      {open && <div className="aq-offcanvas-backdrop d-lg-none" onClick={() => setOpen(false)} />}
      <aside className={`aq-sidebar ${open ? 'open' : ''}`} aria-label="Menú lateral">
        <div className="d-flex align-items-center justify-content-between px-2">
          <Brand to="/" />
          <button type="button" className="btn btn-ghost btn-sm d-lg-none" onClick={() => setOpen(false)} aria-label="Cerrar menú">
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="aq-sidebar-section">{ROLE_LABELS[user.role]}</div>
        <nav className="aq-sidenav">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <i className={`bi ${item.icon}`} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="aq-sidebar-section">Cuenta</div>
        <nav className="aq-sidenav">
          <NavLink to="/perfil"><i className="bi bi-person-circle" /> Mi perfil</NavLink>
          <a href="/" onClick={(e) => { e.preventDefault(); logout(); }}><i className="bi bi-box-arrow-left" /> Cerrar sesión</a>
        </nav>
        {cta && (
          <div className="aq-sidebar-cta mt-4">
            <strong>{cta.title}</strong>
            <p>{cta.text}</p>
            <Link to={cta.to} className="btn btn-accent btn-sm position-relative">{cta.label}</Link>
          </div>
        )}
      </aside>

      <div className="aq-main">
        <header className="aq-topbar">
          <button type="button" className="btn btn-light btn-sm d-lg-none" onClick={() => setOpen(true)} aria-label="Abrir menú">
            <i className="bi bi-list fs-5" />
          </button>
          <div className="ms-auto d-flex align-items-center gap-2">
            {user.demo && <DemoBadge />}
            <div className="position-relative" ref={menuRef}>
              <button type="button" className="aq-user-chip" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu}>
                <span className="aq-avatar">{initials(user.fullName)}</span>
                <span className="d-none d-sm-block text-start lh-sm">
                  <span className="d-block fw-bold small">{user.fullName}</span>
                  <span className="d-block text-muted" style={{ fontSize: '0.75rem' }}>{ROLE_LABELS[user.role]}</span>
                </span>
                <i className="bi bi-chevron-down small text-muted" />
              </button>
              {menu && (
                <div className="dropdown-menu show end-0 mt-2" role="menu" style={{ right: 0, left: 'auto' }}>
                  <Link className="dropdown-item" to="/perfil" role="menuitem"><i className="bi bi-person me-2" />Mi perfil</Link>
                  <button type="button" className="dropdown-item text-danger" role="menuitem" onClick={logout}>
                    <i className="bi bi-box-arrow-left me-2" />Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="aq-content" id="contenido">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
