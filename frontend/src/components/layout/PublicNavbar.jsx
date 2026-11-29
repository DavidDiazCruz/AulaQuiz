import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Brand from '../ui/Brand';
import { homeFor, useAuth } from '../../context/AuthContext';

export default function PublicNavbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => setOpen(false);
  return (
    <nav className={`navbar navbar-expand-lg aq-navbar ${scrolled ? 'scrolled' : ''}`} aria-label="Navegación principal">
      <div className="container py-1">
        <Brand />
        <button className="navbar-toggler" type="button" aria-controls="public-nav" aria-expanded={open}
          aria-label="Abrir menú" onClick={() => setOpen((o) => !o)}>
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'} fs-4`} />
        </button>
        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`} id="public-nav">
          <ul className="navbar-nav mx-auto gap-lg-1 mt-3 mt-lg-0">
            <li className="nav-item"><a className="nav-link" href="/#como-funciona" onClick={close}>Cómo funciona</a></li>
            <li className="nav-item"><a className="nav-link" href="/#beneficios" onClick={close}>Beneficios</a></li>
            <li className="nav-item"><a className="nav-link" href="/#funcionalidades" onClick={close}>Funcionalidades</a></li>
            <li className="nav-item"><a className="nav-link" href="/#partida" onClick={close}>Ver una partida</a></li>
            <li className="nav-item"><a className="nav-link" href="/#demostracion" onClick={close}>Demostración</a></li>
          </ul>
          <div className="d-flex flex-column flex-lg-row gap-2 py-3 py-lg-0">
            {user ? (
              <Link to={homeFor(user.role)} className="btn btn-primary" onClick={close}>
                <i className="bi bi-grid-1x2" /> Ir a mi panel
              </Link>
            ) : (
              <>
                <NavLink to="/login" className="btn btn-ghost" onClick={close}>Iniciar sesión</NavLink>
                <NavLink to="/registro" className="btn btn-primary" onClick={close}>Crear cuenta gratis</NavLink>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
