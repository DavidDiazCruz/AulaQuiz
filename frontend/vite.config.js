import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, /api, /uploads y /ws se redirigen al backend Spring Boot (puerto 8080 por defecto).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.VITE_DEV_BACKEND || 'http://localhost:8080';
  // Para el navegador, las peticiones al proxy son del mismo origen; quitamos el encabezado Origin
  // para que el backend no las rechace por CORS si Vite usa otro puerto (5174, 5175...) o una IP de la red.
  const stripOrigin = (proxy) => {
    proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
    proxy.on('proxyReqWs', (proxyReq) => proxyReq.removeHeader('origin'));
  };
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target: backend, changeOrigin: true, configure: stripOrigin },
        '/uploads': { target: backend, changeOrigin: true, configure: stripOrigin },
        '/ws': { target: backend.replace(/^http/, 'ws'), ws: true, changeOrigin: true, configure: stripOrigin },
      },
    },
  };
});
