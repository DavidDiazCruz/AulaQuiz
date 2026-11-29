import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { OPTION_STYLES } from '../../utils/format';
import { homeFor, useAuth } from '../../context/AuthContext';
import DemoVideo from '../../components/layout/DemoVideo'; 

const PREVIEW_OPTIONS = ['Júpiter', 'Saturno', 'Neptuno', 'Tierra'];

/** Vista ilustrativa animada: no consulta datos reales. */
function GamePreview() {
  const [seconds, setSeconds] = useState(12);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (revealed) {
      const id = setTimeout(() => { setRevealed(false); setSeconds(12); }, 2600);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      if (seconds <= 1) { setSeconds(0); setRevealed(true); } else setSeconds(seconds - 1);
    }, 700);
    return () => clearTimeout(id);
  }, [seconds, revealed]);

  return (
    <div className="aq-preview" aria-label="Vista ilustrativa de una pregunta en AulaQuiz">
      <div className="aq-float-card one">
        <span className="ic tone-mint"><i className="bi bi-people-fill" /></span>
        <span>28 estudiantes<br /><small className="text-muted">en la sala</small></span>
      </div>
      <div className="aq-preview-device">
        <div className="aq-preview-top">
          <span><i className="bi bi-broadcast me-1" /> Pregunta 3 de 10</span>
          <span className="aq-preview-timer" aria-hidden="true">{seconds}</span>
        </div>
        <div className="aq-preview-q">¿Cuál es el planeta más grande del Sistema Solar?</div>
        <div className="aq-options">
          {PREVIEW_OPTIONS.map((text, i) => {
            const st = OPTION_STYLES[i];
            const cls = revealed ? (i === 0 ? 'is-correct' : 'dimmed') : '';
            return (
              <div key={text} className={`aq-option opt-${st.key} ${cls}`} aria-hidden="true">
                <span className="shape"><i className={`bi ${st.shape}`} /></span>
                <span className="txt">{text}</span>
                {revealed && i === 0 && <i className="bi bi-check-circle-fill verdict" />}
              </div>
            );
          })}
        </div>
      </div>
      <div className="aq-float-card two">
        <span className="ic tone-accent"><i className="bi bi-trophy-fill" /></span>
        <span>+940 pts<br /><small className="text-muted">respuesta rápida</small></span>
      </div>
    </div>
  );
}

const STEPS = [
  { title: 'Crea tu trivia', text: 'Escribe preguntas de selección múltiple o verdadero/falso, define el tiempo y agrega imágenes o videos.' },
  { title: 'Publica y comparte', text: 'AulaQuiz genera un código único. Tus estudiantes lo ingresan desde cualquier dispositivo.' },
  { title: 'Juega en vivo o a su ritmo', text: 'Lanza una partida grupal sincronizada en clase o deja la actividad abierta para resolverla individualmente.' },
  { title: 'Revisa los resultados', text: 'Puntajes, aciertos, tiempos y clasificación quedan guardados para analizar el aprendizaje.' },
];

const FEATURES = [
  { icon: 'bi-broadcast', tone: 'coral', title: 'Partidas en tiempo real', text: 'Preguntas sincronizadas por WebSocket, sala de espera y clasificación en vivo.' },
  { icon: 'bi-stopwatch', tone: 'accent', title: 'Tiempo por pregunta', text: 'Cada pregunta tiene su propio límite; responder rápido suma más puntos.' },
  { icon: 'bi-shield-check', tone: 'mint', title: 'Corrección en el servidor', text: 'Las respuestas y puntajes se validan en el backend: nadie puede alterar su resultado.' },
  { icon: 'bi-images', tone: 'sky', title: 'Recursos multimedia', text: 'Imágenes, videos de YouTube o Vimeo y enlaces a material de apoyo en cada pregunta.' },
  { icon: 'bi-graph-up-arrow', tone: 'primary', title: 'Resultados e historial', text: 'Porcentaje de aciertos, respuestas correctas e incorrectas y revisión pregunta a pregunta.' },
  { icon: 'bi-phone', tone: 'primary', title: 'En cualquier pantalla', text: 'Diseño adaptable para computadores, tabletas y celulares, ideal para el aula.' },
];

export default function Landing() {
  const { user } = useAuth();
  const primaryCta = user ? { to: homeFor(user.role), label: 'Ir a mi panel' } : { to: '/registro', label: 'Crear cuenta gratis' };

  return (
    <>
      <PublicNavbar />
      <main>
        <section className="aq-hero">
          <div className="container position-relative">
            <div className="row align-items-center g-5">
              <div className="col-lg-6 aq-fade-in">
                <span className="aq-hero-pill mb-4"><span>Nuevo</span> Partidas grupales en tiempo real</span>
                <h1 className="mb-4">Aprender jugando, <span className="hl">evaluar</span> al instante.</h1>
                <p className="lead mb-4">
                  AulaQuiz es la plataforma de trivias educativas donde los docentes crean cuestionarios
                  interactivos y los estudiantes participan desde cualquier dispositivo, solos o en grupo,
                  con resultados inmediatos.
                </p>
                <div className="d-flex flex-wrap gap-3 mb-4">
                  <Link to={primaryCta.to} className="btn btn-primary btn-lg">
                    {primaryCta.label} <i className="bi bi-arrow-right" />
                  </Link>
                  <Link to="/estudiante/actividades#unirse" className="btn btn-outline-primary btn-lg">
                    <i className="bi bi-123" /> Tengo un código
                  </Link>
                </div>
                <div className="aq-hero-proof">
                  <span><i className="bi bi-check-circle-fill" />Gratis para el aula</span>
                  <span><i className="bi bi-check-circle-fill" />Sin instalar nada</span>
                  <span><i className="bi bi-check-circle-fill" />Resultados guardados</span>
                </div>
              </div>
              <div className="col-lg-6">
                <GamePreview />
              </div>
            </div>
          </div>
        </section>

        <section className="aq-section alt" id="como-funciona">
          <div className="container">
            <div className="aq-section-title">
              <span className="aq-eyebrow"><i className="bi bi-lightning-charge-fill" /> Cómo funciona</span>
              <h2>De la idea a la partida en cuatro pasos</h2>
              <p>Sin configuraciones complicadas: prepara tu actividad y compártela con un código.</p>
            </div>
            <div className="row g-3 aq-stagger">
              {STEPS.map((s, i) => (
                <div className="col-md-6 col-lg-3" key={s.title}>
                  <div className="aq-card aq-step hoverable">
                    <div className="aq-step-num">{i + 1}</div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="aq-section" id="beneficios">
          <div className="container">
            <div className="aq-section-title">
              <span className="aq-eyebrow"><i className="bi bi-heart-fill" /> Beneficios</span>
              <h2>Pensado para quien enseña y para quien aprende</h2>
            </div>
            <div className="row g-4">
              <div className="col-lg-6">
                <div className="aq-audience teacher">
                  <span className="tag">Docentes</span>
                  <h3 className="mt-3">Evalúa sin perder la energía de la clase</h3>
                  <ul>
                    <li><i className="bi bi-check2-circle" />Crea, edita, publica o archiva tus trivias cuando quieras.</li>
                    <li><i className="bi bi-check2-circle" />Controla el ritmo de la partida: inicia, cierra y avanza preguntas.</li>
                    <li><i className="bi bi-check2-circle" />Consulta estadísticas, promedios y la clasificación de cada actividad.</li>
                    <li><i className="bi bi-check2-circle" />Revisa las respuestas de cada estudiante pregunta por pregunta.</li>
                  </ul>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="aq-audience student">
                  <span className="tag">Estudiantes</span>
                  <h3 className="mt-3">Participa, compite y mejora</h3>
                  <ul>
                    <li><i className="bi bi-check2-circle" />Únete a la partida con un código, desde el celular o el computador.</li>
                    <li><i className="bi bi-check2-circle" />Recibe retroalimentación inmediata y explicaciones de cada respuesta.</li>
                    <li><i className="bi bi-check2-circle" />Practica a tu ritmo con las actividades individuales disponibles.</li>
                    <li><i className="bi bi-check2-circle" />Consulta tu historial y sigue tu progreso.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="aq-section alt" id="funcionalidades">
          <div className="container">
            <div className="aq-section-title">
              <span className="aq-eyebrow"><i className="bi bi-stars" /> Funcionalidades</span>
              <h2>Todo lo necesario para una clase interactiva</h2>
            </div>
            <div className="row g-3 aq-stagger">
              {FEATURES.map((f) => (
                <div className="col-md-6 col-lg-4" key={f.title}>
                  <div className="aq-card aq-feature hoverable">
                    <div className={`aq-stat-icon tone-${f.tone}`}><i className={`bi ${f.icon}`} /></div>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="aq-section" id="partida">
          <div className="container">
            <div className="aq-section-title">
              <span className="aq-eyebrow"><i className="bi bi-joystick" /> Así se ve una partida</span>
              <h2>Sala de espera, pregunta y podio</h2>
              <p>Vista ilustrativa del flujo de una partida grupal en AulaQuiz.</p>
            </div>
            <div className="row g-4 align-items-stretch">
              <div className="col-lg-4">
                <div className="aq-card h-100 aq-card-body text-center">
                  <span className="aq-badge aq-badge-waiting mb-3">1 · Sala de espera</span>
                  <p className="text-muted small mb-2">Código para unirse</p>
                  <div className="aq-code fs-3 d-inline-block mb-3">K7PX3Q</div>
                  <div className="d-flex flex-wrap justify-content-center gap-2">
                    {['Valentina', 'Mateo', 'Sofía', 'Samuel', 'Isabella'].map((n) => (
                      <span key={n} className="aq-badge aq-badge-soft"><i className="bi bi-person-fill" />{n}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="aq-card h-100 aq-card-body">
                  <span className="aq-badge aq-badge-live mb-3">2 · Pregunta en vivo</span>
                  <p className="fw-bold mb-3">La fotosíntesis ocurre principalmente en las hojas.</p>
                  <div className="d-grid gap-2">
                    <div className="aq-option opt-b" style={{ minHeight: 52 }}><span className="shape"><i className="bi bi-diamond-fill" /></span><span className="txt">Verdadero</span></div>
                    <div className="aq-option opt-a" style={{ minHeight: 52 }}><span className="shape"><i className="bi bi-triangle-fill" /></span><span className="txt">Falso</span></div>
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="aq-card h-100 aq-card-body">
                  <span className="aq-badge aq-badge-finished mb-3">3 · Clasificación</span>
                  <ol className="aq-leaderboard">
                    {[['Sofía', 4820], ['Mateo', 4310], ['Valentina', 3990]].map(([n, p], i) => (
                      <li key={n}><span className={`aq-rank r${i + 1}`}>{i + 1}</span><span className="name">{n}</span><span className="pts">{p.toLocaleString('es')}</span></li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        <DemoVideo />
        
        <section className="pb-2">
          <div className="container">
            <div className="aq-cta text-center">
              <span className="aq-cta-shape" style={{ width: 220, height: 220, left: -60, top: -80, transform: 'rotate(20deg)' }} />
              <span className="aq-cta-shape" style={{ width: 160, height: 160, right: -40, bottom: -50, background: '#FFC53D', opacity: 0.35 }} />
              <div className="position-relative">
                <h2 className="mb-3">Tu próxima clase puede ser una partida</h2>
                <p className="mb-4 mx-auto" style={{ maxWidth: 560 }}>
                  Regístrate como docente para crear trivias o como estudiante para unirte a las actividades de tu curso.
                </p>
                <div className="d-flex flex-wrap justify-content-center gap-3">
                  <Link to="/registro?perfil=docente" className="btn btn-accent btn-lg"><i className="bi bi-easel2" /> Soy docente</Link>
                  <Link to="/registro?perfil=estudiante" className="btn btn-light btn-lg"><i className="bi bi-backpack" /> Soy estudiante</Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
