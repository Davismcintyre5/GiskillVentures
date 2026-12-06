import { useEffect } from 'react';
import { useContext } from 'react';
import { SocketContext } from '@/context/SocketContext';

export const useSocketEvent = <T = unknown>(
  event: string,
  handler: (payload: T) => void,
): void => {
  const { socket } = useContext(SocketContext);

  useEffect(() => {
    if (!socket) return;
    const listener = (payload: T) => handler(payload);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [socket, event, handler]);
};

export default useSocketEvent;