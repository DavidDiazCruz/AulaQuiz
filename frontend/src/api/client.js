import axios from 'axios';

/** URL base del backend. Vacía en desarrollo (el proxy de Vite redirige /api). */
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const WS_URL = (() => {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  if (API_URL) return API_URL.replace(/^http/, 'ws') + '/ws';
  const { protocol, host } = window.location;
  return `${protocol === 'https:' ? 'wss' : 'ws'}://${host}/ws`;
})();

const TOKEN_KEY = 'aulaquiz.token';

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (token) => {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* almacenamiento no disponible */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* almacenamiento no disponible */ }
  },
};

const client = axios.create({ baseURL: `${API_URL}/api`, timeout: 20000 });

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login') && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

/** Extrae un mensaje legible de un error de Axios. */
export function errorMessage(error, fallback = 'Ocurrió un error. Intenta de nuevo.') {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') return 'El servidor tardó demasiado en responder.';
  if (!error.response) return 'No hay conexión con el servidor. Verifica que el backend esté en ejecución.';
  if (error.response.data?.message) return error.response.data.message;
  if (error.response.status === 403) {
    return 'El servidor rechazó la petición desde esta dirección (CORS). Revisa CORS_ALLOWED_ORIGINS en el backend.';
  }
  return fallback;
}

export function fieldErrors(error) {
  return error?.response?.data?.fieldErrors || {};
}

export default client;
