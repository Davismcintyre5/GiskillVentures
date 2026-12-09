import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AppSidebar from './appSidebar';
import AppHeader from './appHeader';
import AppFooter from './appFooter';
import ResponsiveLayout from '@/layouts/responsiveLayout';
import { Drawer } from '@/components/ui';

export default function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <ResponsiveLayout>
      <div className="flex h-screen overflow-hidden bg-surface">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex">
          <AppSidebar />
        </div>

        {/* Mobile Drawer */}
        <Drawer 
          open={isMobileMenuOpen} 
          onClose={() => setIsMobileMenuOpen(false)}
          side="left"
        >
          <div className="h-full" onClick={() => setIsMobileMenuOpen(false)}>
            <AppSidebar />
          </div>
        </Drawer>

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto bg-surface-muted p-4 md:p-6">
            <Outlet />
          </main>
          <AppFooter />
        </div>
      </div>
    </ResponsiveLayout>
  );
}