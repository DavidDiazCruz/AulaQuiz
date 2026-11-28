import { useEffect, useRef, useState } from 'react';
import { mediaApi } from '../../api/services';
import { errorMessage, fieldErrors } from '../../api/client';
import { OPTION_STYLES, mediaUrl, videoEmbedUrl } from '../../utils/format';

const TIME_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300];
const POINT_OPTIONS = [0, 500, 1000, 2000];
const ALLOWED_IMAGES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_MB = 5;

const emptyQuestion = () => ({
  type: 'MULTIPLE_CHOICE',
  text: '',
  timeLimitSeconds: 20,
  points: 1000,
  imageUrl: '',
  videoUrl: '',
  resourceUrl: '',
  explanation: '',
  options: [
    { text: '', correct: true }, { text: '', correct: false },
    { text: '', correct: false }, { text: '', correct: false },
  ],
});

const isHttpUrl = (v) => { try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };

/** Formulario modal para crear o editar una pregunta. */
export default function QuestionForm({ initial, onSave, onClose }) {
  const [q, setQ] = useState(() => (initial ? {
    ...emptyQuestion(), ...initial,
    imageUrl: initial.imageUrl || '', videoUrl: initial.videoUrl || '',
    resourceUrl: initial.resourceUrl || '', explanation: initial.explanation || '',
    options: initial.options.map((o) => ({ id: o.id, text: o.text, correct: o.correct })),
  } : emptyQuestion()));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, saving]);

  const set = (field, value) => setQ((s) => ({ ...s, [field]: value }));

  const changeType = (type) => {
    if (type === q.type) return;
    if (type === 'TRUE_FALSE') {
      const trueCorrect = q.type === 'TRUE_FALSE' ? q.options[0]?.correct : true;
      setQ((s) => ({ ...s, type, options: [{ text: 'Verdadero', correct: trueCorrect }, { text: 'Falso', correct: !trueCorrect }] }));
    } else {
      setQ((s) => ({ ...s, type, options: emptyQuestion().options }));
    }
  };

  const setOption = (i, patch) => setQ((s) => ({ ...s, options: s.options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)) }));
  const markCorrect = (i) => setQ((s) => ({ ...s, options: s.options.map((o, idx) => ({ ...o, correct: idx === i })) }));
  const addOption = () => q.options.length < 6 && set('options', [...q.options, { text: '', correct: false }]);
  const removeOption = (i) => {
    if (q.options.length <= 2) return;
    const next = q.options.filter((_, idx) => idx !== i);
    if (!next.some((o) => o.correct)) next[0].correct = true;
    set('options', next);
  };

  const upload = async (file) => {
    if (!file) return;
    if (!ALLOWED_IMAGES.includes(file.type)) { setErrors((e) => ({ ...e, imageUrl: 'Usa una imagen JPG, PNG, GIF o WEBP' })); return; }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) { setErrors((e) => ({ ...e, imageUrl: `La imagen supera ${MAX_IMAGE_MB} MB` })); return; }
    setUploading(true);
    setErrors((e) => ({ ...e, imageUrl: undefined }));
    try {
      const { url } = await mediaApi.uploadImage(file);
      set('imageUrl', url);
    } catch (err) {
      setErrors((e) => ({ ...e, imageUrl: errorMessage(err, 'No se pudo subir la imagen') }));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const validate = () => {
    const e = {};
    if (!q.text.trim()) e.text = 'Escribe el enunciado de la pregunta';
    else if (q.text.length > 500) e.text = 'Máximo 500 caracteres';
    if (q.type === 'MULTIPLE_CHOICE') {
      if (q.options.some((o) => !o.text.trim())) e.options = 'Completa el texto de todas las opciones o elimina las vacías';
      const texts = q.options.map((o) => o.text.trim().toLowerCase());
      if (new Set(texts).size !== texts.length) e.options = 'Las opciones no pueden repetirse';
    }
    if (q.options.filter((o) => o.correct).length !== 1) e.options = 'Marca exactamente una respuesta correcta';
    if (q.imageUrl && !q.imageUrl.startsWith('/uploads/') && !isHttpUrl(q.imageUrl)) e.imageUrl = 'Debe ser un enlace http(s) válido';
    if (q.videoUrl && !isHttpUrl(q.videoUrl)) e.videoUrl = 'Debe ser un enlace http(s) válido';
    if (q.resourceUrl && !isHttpUrl(q.resourceUrl)) e.resourceUrl = 'Debe ser un enlace http(s) válido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({
        ...q,
        text: q.text.trim(),
        timeLimitSeconds: Number(q.timeLimitSeconds),
        points: Number(q.points),
        options: q.options.map((o) => ({ id: o.id ?? null, text: o.text.trim(), correct: o.correct })),
      });
    } catch (err) {
      setErrors(fieldErrors(err));
      setServerError(errorMessage(err, 'No se pudo guardar la pregunta'));
      setSaving(false);
    }
  };

  const embed = videoEmbedUrl(q.videoUrl);

  return (
    <div className="aq-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form className="aq-modal wide" role="dialog" aria-modal="true" aria-labelledby="qf-title" onSubmit={submit} noValidate>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 id="qf-title" className="h4 mb-0">{initial ? 'Editar pregunta' : 'Nueva pregunta'}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Cerrar" disabled={saving}><i className="bi bi-x-lg" /></button>
        </div>

        {serverError && <div className="alert alert-danger" role="alert">{serverError}</div>}

        <div className="aq-segment mb-3" role="radiogroup" aria-label="Tipo de pregunta">
          <button type="button" role="radio" aria-checked={q.type === 'MULTIPLE_CHOICE'} className={q.type === 'MULTIPLE_CHOICE' ? 'active' : ''} onClick={() => changeType('MULTIPLE_CHOICE')}>
            <i className="bi bi-ui-radios-grid me-1" /> Selección múltiple
          </button>
          <button type="button" role="radio" aria-checked={q.type === 'TRUE_FALSE'} className={q.type === 'TRUE_FALSE' ? 'active' : ''} onClick={() => changeType('TRUE_FALSE')}>
            <i className="bi bi-toggles me-1" /> Verdadero o falso
          </button>
        </div>

        <div className="mb-3">
          <label htmlFor="qf-text" className="form-label">Enunciado</label>
          <textarea id="qf-text" rows={2} className={`form-control ${errors.text ? 'is-invalid' : ''}`} value={q.text}
            onChange={(e) => set('text', e.target.value)} maxLength={500} placeholder="Escribe la pregunta…" autoFocus />
          <div className="d-flex justify-content-between">
            {errors.text ? <div className="invalid-feedback d-block">{errors.text}</div> : <span />}
            <small className="text-muted">{q.text.length}/500</small>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-6">
            <label htmlFor="qf-time" className="form-label">Tiempo para responder</label>
            <select id="qf-time" className="form-select" value={q.timeLimitSeconds} onChange={(e) => set('timeLimitSeconds', e.target.value)}>
              {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t < 60 ? `${t} segundos` : `${t / 60} min`}</option>)}
            </select>
          </div>
          <div className="col-6">
            <label htmlFor="qf-points" className="form-label">Puntos</label>
            <select id="qf-points" className="form-select" value={q.points} onChange={(e) => set('points', e.target.value)}>
              {POINT_OPTIONS.map((p) => <option key={p} value={p}>{p === 0 ? 'Sin puntos (práctica)' : p === 2000 ? '2000 (doble)' : p}</option>)}
            </select>
          </div>
        </div>

        <fieldset className="mb-3">
          <legend className="form-label">Opciones de respuesta <span className="text-muted fw-normal">· marca la correcta</span></legend>
          <div className="d-flex flex-column gap-2">
            {q.options.map((o, i) => {
              const st = OPTION_STYLES[i];
              return (
                <div className="aq-option-row" key={i}>
                  <span className="marker" style={{ background: `var(--aq-opt-${st.key})` }} aria-hidden="true"><i className={`bi ${st.shape}`} /></span>
                  <input className="form-control" value={o.text} disabled={q.type === 'TRUE_FALSE'} maxLength={200}
                    onChange={(e) => setOption(i, { text: e.target.value })} placeholder={`Opción ${i + 1}`} aria-label={`Texto de la opción ${i + 1}`} />
                  <button type="button" className={`aq-correct-toggle ${o.correct ? 'on' : ''}`} onClick={() => markCorrect(i)}
                    aria-pressed={o.correct} aria-label={`Marcar opción ${i + 1} como correcta`}>
                    <i className={`bi ${o.correct ? 'bi-check-circle-fill' : 'bi-circle'}`} /> <span className="d-none d-sm-inline">Correcta</span>
                  </button>
                  {q.type === 'MULTIPLE_CHOICE' && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeOption(i)} disabled={q.options.length <= 2} aria-label={`Eliminar opción ${i + 1}`}>
                      <i className="bi bi-trash" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {errors.options && <div className="invalid-feedback d-block">{errors.options}</div>}
          {q.type === 'MULTIPLE_CHOICE' && q.options.length < 6 && (
            <button type="button" className="btn btn-light btn-sm mt-2" onClick={addOption}><i className="bi bi-plus-lg" /> Agregar opción</button>
          )}
        </fieldset>

        <details className="mb-3" open={!!(q.imageUrl || q.videoUrl || q.resourceUrl || q.explanation)}>
          <summary className="form-label" style={{ cursor: 'pointer' }}><i className="bi bi-images me-1" /> Multimedia y explicación (opcional)</summary>
          <div className="pt-2">
            <label className="form-label">Imagen</label>
            <div className="aq-dropzone mb-2">
              {q.imageUrl ? (
                <div className="d-flex align-items-center gap-3 text-start">
                  <img src={mediaUrl(q.imageUrl)} alt="Vista previa" style={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 10 }} />
                  <div className="flex-grow-1 small text-truncate">{q.imageUrl}</div>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => set('imageUrl', '')}>Quitar</button>
                </div>
              ) : (
                <>
                  <input ref={fileRef} type="file" accept={ALLOWED_IMAGES.join(',')} className="d-none" id="qf-file" onChange={(e) => upload(e.target.files?.[0])} />
                  <label htmlFor="qf-file" className="btn btn-outline-primary btn-sm mb-1" aria-disabled={uploading}>
                    {uploading ? <><span className="spinner-border spinner-border-sm" /> Subiendo…</> : <><i className="bi bi-upload" /> Subir imagen</>}
                  </label>
                  <div className="small text-muted">JPG, PNG, GIF o WEBP · máximo {MAX_IMAGE_MB} MB · o pega un enlace abajo</div>
                </>
              )}
            </div>
            {!q.imageUrl && (
              <input className={`form-control mb-1 ${errors.imageUrl ? 'is-invalid' : ''}`} placeholder="https://… (enlace a una imagen)"
                value={q.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} aria-label="Enlace de imagen" />
            )}
            {errors.imageUrl && <div className="invalid-feedback d-block">{errors.imageUrl}</div>}

            <label htmlFor="qf-video" className="form-label mt-3">Enlace a video</label>
            <input id="qf-video" className={`form-control ${errors.videoUrl ? 'is-invalid' : ''}`} placeholder="https://www.youtube.com/watch?v=…"
              value={q.videoUrl} onChange={(e) => set('videoUrl', e.target.value)} />
            <div className={errors.videoUrl ? 'invalid-feedback d-block' : 'form-text'}>
              {errors.videoUrl || (q.videoUrl ? (embed ? 'Se mostrará embebido (YouTube/Vimeo).' : 'Se mostrará como enlace.') : 'YouTube y Vimeo se muestran embebidos.')}
            </div>

            <label htmlFor="qf-res" className="form-label mt-3">Recurso externo</label>
            <input id="qf-res" className={`form-control ${errors.resourceUrl ? 'is-invalid' : ''}`} placeholder="https://… (lectura, documento, sitio web)"
              value={q.resourceUrl} onChange={(e) => set('resourceUrl', e.target.value)} />
            {errors.resourceUrl && <div className="invalid-feedback d-block">{errors.resourceUrl}</div>}

            <label htmlFor="qf-exp" className="form-label mt-3">Explicación de la respuesta</label>
            <textarea id="qf-exp" rows={2} className="form-control" maxLength={500} value={q.explanation}
              onChange={(e) => set('explanation', e.target.value)} placeholder="Se muestra al estudiante después de responder" />
          </div>
        </details>

        <div className="d-flex justify-content-end gap-2 pt-2">
          <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
            {saving && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
            {initial ? 'Guardar cambios' : 'Agregar pregunta'}
          </button>
        </div>
      </form>
    </div>
  );
}
