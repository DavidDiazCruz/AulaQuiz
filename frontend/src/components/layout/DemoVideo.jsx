import { videoEmbedUrl } from '../../utils/format';

/*
 * Sección con el video de demostración del proyecto (YouTube).
 */
const DEMO_VIDEO_URL = import.meta.env.VITE_DEMO_VIDEO_URL || '';

export default function DemoVideo() {
  const embed = videoEmbedUrl(DEMO_VIDEO_URL);
  if (!embed) return null;

  return (
    <section className="aq-section alt" id="demostracion">
      <div className="container">
        <div className="aq-section-title">
          <span className="aq-eyebrow"><i className="bi bi-play-circle-fill" /> Demostración</span>
          <h2>Cómo se construyó AulaQuiz</h2>
          <p>
            Recorrido por el código, la base de datos y el despliegue, y una partida de prueba
            funcionando de principio a fin.
          </p>
        </div>
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="ratio ratio-16x9 rounded-4 overflow-hidden shadow-sm">
              <iframe
                src={embed}
                title="Video de demostración de la creación de AulaQuiz"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
