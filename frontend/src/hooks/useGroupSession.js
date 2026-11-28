import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionApi } from '../api/services';
import { errorMessage } from '../api/client';
import { useSessionSocket } from './useSessionSocket';

/**
 * Estado de una partida grupal: carga inicial por REST + actualizaciones por WebSocket.
 * Descarta mensajes más antiguos que el estado actual (por serverTime) y conserva la info privada `me`.
 */
export function useGroupSession(sessionId, { refetchOn = [] } = {}) {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const lastTime = useRef(0);
  const refetchRef = useRef(refetchOn);
  refetchRef.current = refetchOn;

  const accept = useCallback((incoming) => {
    const t = new Date(incoming.serverTime).getTime();
    if (t < lastTime.current) return false;
    lastTime.current = t;
    setState((prev) => ({ ...incoming, me: incoming.me ?? prev?.me }));
    return true;
  }, []);

  const refresh = useCallback(async () => {
    try {
      accept(await sessionApi.state(sessionId));
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [sessionId, accept]);

  useEffect(() => { refresh(); }, [refresh]);

  const onMessage = useCallback((incoming) => {
    if (accept(incoming) && refetchRef.current.includes(incoming.event)) refresh();
  }, [accept, refresh]);

  const { connected } = useSessionSocket(sessionId, onMessage, refresh);
  return { state, setState: accept, error, refresh, connected };
}
