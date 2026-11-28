import { useEffect, useState } from 'react';

/**
 * Cuenta regresiva hacia `deadline` (ISO) corrigiendo el desfase entre el reloj del servidor y el del
 * navegador usando `serverTime` (ISO enviado por el backend en la misma respuesta).
 */
export function useCountdown(deadline, serverTime, totalSeconds) {
  const [remainingMs, setRemainingMs] = useState(() => compute(deadline, serverTime));

  useEffect(() => {
    if (!deadline) {
      setRemainingMs(null);
      return undefined;
    }
    const offset = serverTime ? new Date(serverTime).getTime() - Date.now() : 0;
    const end = new Date(deadline).getTime();
    const tick = () => setRemainingMs(Math.max(0, end - (Date.now() + offset)));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [deadline, serverTime]);

  const seconds = remainingMs == null ? null : Math.ceil(remainingMs / 1000);
  const fraction = remainingMs == null || !totalSeconds ? 1 : Math.min(1, remainingMs / (totalSeconds * 1000));
  return { remainingMs, seconds, fraction, expired: remainingMs === 0 };
}

function compute(deadline, serverTime) {
  if (!deadline) return null;
  const offset = serverTime ? new Date(serverTime).getTime() - Date.now() : 0;
  return Math.max(0, new Date(deadline).getTime() - (Date.now() + offset));
}
