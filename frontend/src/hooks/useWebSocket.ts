import { useEffect, useRef, useState, useCallback } from 'react';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuthStore } from '../store/authStore';

export const useWebSocket = (topic?: string, onMessage?: (message: any) => void) => {
  const [isConnected, setIsConnected] = useState(false);
  const clientRef = useRef<Client | null>(null);
  const pendingMessagesRef = useRef<{ destination: string; body: any }[]>([]);
  const onMessageRef = useRef(onMessage);
  const { token } = useAuthStore();

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!token) return;

    const getWsEndpoint = (): string => {
      let wsEnv = (import.meta.env.VITE_WS_URL || '').trim();
      if (wsEnv.includes('dunglish-backend.onrender.com')) {
        wsEnv = wsEnv.replace('dunglish-backend.onrender.com', 'dunglish.onrender.com');
      }
      if (wsEnv) {
        if (!wsEnv.startsWith('http://') && !wsEnv.startsWith('https://') && !wsEnv.startsWith('/')) {
          wsEnv = `https://${wsEnv}`;
        }
        return wsEnv;
      }
      let apiEnv = (import.meta.env.VITE_API_URL || '').trim();
      if (apiEnv.includes('dunglish-backend.onrender.com')) {
        apiEnv = apiEnv.replace('dunglish-backend.onrender.com', 'dunglish.onrender.com');
      }
      if (apiEnv) {
        if (!apiEnv.startsWith('http://') && !apiEnv.startsWith('https://') && !apiEnv.startsWith('/')) {
          apiEnv = `https://${apiEnv}`;
        }
        const clean = apiEnv.replace(/\/api\/?$/, '');
        return `${clean}/ws`;
      }
      if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        return 'https://dunglish.onrender.com/ws';
      }
      return '/ws';
    };

    const wsUrl = `${getWsEndpoint()}?token=${encodeURIComponent(token)}`;

    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
        token: token
      },
      debug: () => {},
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    client.onConnect = () => {
      setIsConnected(true);
      if (topic) {
        client.subscribe(topic, (message: IMessage) => {
          if (message.body) {
            try {
              onMessageRef.current?.(JSON.parse(message.body));
            } catch (err) {
              console.error('Error parsing WebSocket message', err);
            }
          }
        });
      }

      // Flush messages queued prior to connection completion
      while (pendingMessagesRef.current.length > 0) {
        const item = pendingMessagesRef.current.shift();
        if (item) {
          try {
            client.publish({
              destination: item.destination,
              body: JSON.stringify(item.body),
            });
          } catch (err) {
            console.warn('Failed to publish queued message', err);
          }
        }
      }
    };

    client.onDisconnect = () => {
      setIsConnected(false);
    };

    client.onStompError = (frame) => {
      console.warn('STOMP broker error', frame);
    };

    client.onWebSocketError = (event) => {
      console.warn('WebSocket connection error', event);
    };

    client.activate();
    clientRef.current = client;

    return () => {
      try {
        client.deactivate();
      } catch (err) {
        // ignore
      }
    };
  }, [token, topic]);

  const sendMessage = useCallback((destination: string, body: any): boolean => {
    if (clientRef.current && clientRef.current.connected) {
      try {
        clientRef.current.publish({
          destination,
          body: JSON.stringify(body),
        });
        return true;
      } catch (err) {
        console.warn('Failed to publish over WebSocket', err);
        return false;
      }
    } else {
      // Buffer message to be sent as soon as connection is ready
      pendingMessagesRef.current.push({ destination, body });
      return true;
    }
  }, []);

  return { isConnected, sendMessage };
};
