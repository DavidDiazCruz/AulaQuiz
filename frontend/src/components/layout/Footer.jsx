import { Link } from 'react-router-dom';
import Brand from '../ui/Brand';

export default function Footer() {
  return (
    <footer className="aq-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-5">
            <Brand onDark />
            <p className="mt-3" style={{ maxWidth: 360 }}>
              Trivias y cuestionarios interactivos para aprender jugando, evaluar al instante y
              conectar a docentes y estudiantes dentro y fuera del aula.
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <h4>Plataforma</h4>
            <ul>
              <li><a href="/#como-funciona">Cómo funciona</a></li>
              <li><a href="/#funcionalidades">Funcionalidades</a></li>
              <li><a href="/#partida">Vista de partida</a></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h4>Cuenta</h4>
            <ul>
              <li><Link to="/registro">Crear cuenta</Link></li>
              <li><Link to="/login">Iniciar sesión</Link></li>
              <li><Link to="/estudiante/actividades">Unirse con código</Link></li>
            </ul>
          </div>
          <div className="col-lg-3">
            <h4>Para docentes</h4>
            <p className="mb-3">Crea tu primera trivia en minutos y lánzala en clase con un código.</p>
            <Link to="/registro?perfil=docente" className="btn btn-accent btn-sm">Empezar ahora</Link>
          </div>
        </div>
        <div className="aq-footer-bottom d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>© {new Date().getFullYear()} AulaQuiz. Proyecto educativo.</span>
          <span>Hecho con Spring Boot, React y PostgreSQL.</span>
        </div>
      </div>
    </footer>
  );
}
