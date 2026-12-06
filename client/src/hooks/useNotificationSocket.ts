import { useEffect } from 'react';
import { useContext } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SocketContext } from '@/context/SocketContext';
import { useToast } from './useToast';
import { QUERY_KEYS, SOCKET_EVENTS } from '@/utils/constants';

type NotificationPayload = {
  _id?: string;
  title?: string;
  message?: string;
};

export const useNotificationSocket = (): void => {
  const { socket } = useContext(SocketContext);
  const { toast } = useToast();
  const qc = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    const handler = (payload: NotificationPayload) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      if (payload?.title) {
        toast({ title: payload.title, message: payload.message, variant: 'info' });
      }
    };

    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, handler);
    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, handler);
    };
  }, [socket, qc, toast]);
};

export default useNotificationSocket;