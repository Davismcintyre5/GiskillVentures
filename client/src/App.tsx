import { BrowserRouter, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { useContext } from 'react';
import { queryClient } from '@/api/queryClient';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { SchoolProvider } from '@/context/SchoolContext';
import { AuthProvider } from '@/context/AuthContext';
import { SocketProvider } from '@/context/SocketContext';
import { MaintenanceProvider, MaintenanceContext } from '@/context/MaintenanceContext';
import AppRoutes from '@/routes/AppRoutes';
import { MaintenanceOverlay } from '@/components/public/maintenanceOverlay';
import SeoManager from '@/components/public/seoManager';
import { Spinner } from '@/components/ui';

function AppContent() {
  const { isDown, flags, isLoading } = useContext(MaintenanceContext);
  const location = useLocation();

  const isSchoolRoute = 
    location.pathname.startsWith('/school') || 
    location.pathname.startsWith('/teacher') || 
    location.pathname.startsWith('/trainee');

  if (isLoading && !isSchoolRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isDown('web') && !isSchoolRoute) {
    return <MaintenanceOverlay message={flags?.message} />;
  }

  return <AppRoutes />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <AuthProvider>
              <SocketProvider>
                <MaintenanceProvider>
                  <SchoolProvider>
                    <SeoManager />
                    <AppContent />
                  </SchoolProvider>
                </MaintenanceProvider>
              </SocketProvider>
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}