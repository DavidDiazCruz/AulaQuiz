import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_URL, tokenStore } from '../api/client';

/**
 * Se conecta por WebSocket (STOMP) al tópico de una partida grupal y entrega cada estado recibido.
 * Reconecta automáticamente; `onReconnect` permite sincronizar el estado por REST tras un corte.
 */
export function useSessionSocket(sessionId, onState, onReconnect) {
  const [connected, setConnected] = useState(false);
  const onStateRef = useRef(onState);
  const onReconnectRef = useRef(onReconnect);
  onStateRef.current = onState;
  onReconnectRef.current = onReconnect;

  useEffect(() => {
    if (!sessionId) return undefined;
    let firstConnect = true;
    const client = new Client({
      brokerURL: WS_URL,
      connectHeaders: { Authorization: `Bearer ${tokenStore.get()}` },
      reconnectDelay: 2000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnected(true);
        client.subscribe(`/topic/sessions/${sessionId}`, (message) => {
          try {
            onStateRef.current?.(JSON.parse(message.body));
          } catch {
            /* mensaje inválido: se ignora */
          }
        });
        if (!firstConnect) onReconnectRef.current?.();
        firstConnect = false;
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: () => setConnected(false),
    });
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [sessionId]);

  return { connected };
}
