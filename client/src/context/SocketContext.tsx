import {
  createContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from '@/api/axios';
import { useAuth } from '@/hooks/useAuth';

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
}

export const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
});

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const URL = import.meta.env.VITE_SOCKET_URL
  || apiUrl.replace(/\/api\/?$/, '')
  || window.location.origin;

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const [, force] = useState(0);
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!URL) {
      return;
    }
    if (!user) return;

    const token = getAccessToken();
    if (!token) return;

    const socket = io(URL, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 10_000,
    });

    socketRef.current = socket;

    const onConnect = () => {
      setConnected(true);
      force((n) => n + 1);
    };
    const onDisconnect = () => setConnected(false);
    const onError = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);

    // Let StrictMode's setup/cleanup probe finish before opening the WebSocket.
    const connectTimer = window.setTimeout(() => socket.connect(), 0);

    return () => {
      window.clearTimeout(connectTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isLoading, user]);

  const value = useMemo(
    () => ({ socket: socketRef.current, connected }),
    [connected],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export default SocketProvider;