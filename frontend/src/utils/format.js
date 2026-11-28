import { API_URL } from '../api/client';

const dateFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '—');
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');

export function formatDuration(seconds) {
  if (seconds == null) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

export const formatPercent = (value) => (value == null ? '—' : `${Number(value).toFixed(Number(value) % 1 ? 1 : 0)}%`);
export const formatNumber = (n) => new Intl.NumberFormat('es').format(n ?? 0);

export const STATUS_LABELS = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Publicada',
  ARCHIVED: 'Archivada',
  WAITING: 'En sala de espera',
  IN_PROGRESS: 'En curso',
  FINISHED: 'Finalizada',
  CANCELLED: 'Cancelada',
};

export const ROLE_LABELS = { TEACHER: 'Docente', STUDENT: 'Estudiante', ADMIN: 'Administrador' };
export const MODE_LABELS = { INDIVIDUAL: 'Individual', GROUP: 'Grupal' };
export const TYPE_LABELS = { MULTIPLE_CHOICE: 'Selección múltiple', TRUE_FALSE: 'Verdadero o falso' };

/** Convierte URLs relativas del backend (/uploads/...) en absolutas cuando la API está en otro dominio. */
export function mediaUrl(url) {
  if (!url) return null;
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}

/** Devuelve la URL embebible de YouTube o Vimeo, o null si el enlace no es de esos servicios. */
export function videoEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || (u.pathname.startsWith('/shorts/') ? u.pathname.split('/')[2] : null);
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return /^\d+$/.test(id || '') ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
}

/** Colores y formas de las opciones de respuesta (también ayudan a quien no distingue colores). */
export const OPTION_STYLES = [
  { key: 'a', shape: 'bi-triangle-fill', label: 'A' },
  { key: 'b', shape: 'bi-diamond-fill', label: 'B' },
  { key: 'c', shape: 'bi-circle-fill', label: 'C' },
  { key: 'd', shape: 'bi-square-fill', label: 'D' },
  { key: 'e', shape: 'bi-star-fill', label: 'E' },
  { key: 'f', shape: 'bi-heart-fill', label: 'F' },
];
