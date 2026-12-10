import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMaintenance } from '@/api/public/school';
import { QUERY_KEYS, SOCKET_EVENTS } from '@/utils/constants';
import { SocketContext } from './SocketContext';
import type { MaintenanceSurface } from '@/types/common';

type Flags = {
  web: 'on' | 'off';
  staff: 'on' | 'off';
  trainee: 'on' | 'off';
  allowOnlineAdmission: boolean;
  message: string;
  updatedAt: string;
};

interface MaintenanceContextValue {
  flags: Flags | null;
  isLoading: boolean;
  isDown: (surface: MaintenanceSurface) => boolean;
}

export const MaintenanceContext = createContext<MaintenanceContextValue>({
  flags: null,
  isLoading: true,
  isDown: () => false,
});

export const MaintenanceProvider = ({ children }: { children: ReactNode }) => {
  const qc = useQueryClient();
  const { socket } = useContext(SocketContext);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.MAINTENANCE,
    queryFn: fetchMaintenance,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
  });

  useEffect(() => {
    if (!socket) return;

    const handler = (payload: Partial<Flags>) => {
      const currentFlags = qc.getQueryData<Flags>(QUERY_KEYS.MAINTENANCE);
      if (currentFlags) {
        qc.setQueryData(QUERY_KEYS.MAINTENANCE, { ...currentFlags, ...payload });
      }
    };

    socket.on(SOCKET_EVENTS.MAINTENANCE_UPDATED, handler);
    return () => {
      socket.off(SOCKET_EVENTS.MAINTENANCE_UPDATED, handler);
    };
  }, [socket, qc]);

  const value = useMemo<MaintenanceContextValue>(() => {
    return {
      flags: data || null,
      isLoading,
      isDown: (surface) => {
        if (!data) return false;
        return data[surface] === 'on';
      },
    };
  }, [data, isLoading]);

  return (
    <MaintenanceContext.Provider value={value}>
      {children}
    </MaintenanceContext.Provider>
  );
};

export default MaintenanceProvider;