import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import StudentSidebar from './studentSidebar';
import StudentHeader from './studentHeader';
import StudentFooter from './studentFooter';
import ResponsiveLayout from '@/layouts/responsiveLayout';
import { Drawer } from '@/components/ui';

export default function StudentLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <ResponsiveLayout>
      <div className="flex h-screen overflow-hidden bg-surface">
        <div className="hidden md:flex">
          <StudentSidebar />
        </div>

        <Drawer 
          open={isMobileMenuOpen} 
          onClose={() => setIsMobileMenuOpen(false)}
          side="left"
        >
          <div className="h-full" onClick={() => setIsMobileMenuOpen(false)}>
            <StudentSidebar />
          </div>
        </Drawer>

        <div className="flex flex-1 flex-col overflow-hidden">
          <StudentHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto bg-surface-muted p-4 md:p-6">
            <Outlet />
          </main>
          <StudentFooter />
        </div>
      </div>
    </ResponsiveLayout>
  );
}