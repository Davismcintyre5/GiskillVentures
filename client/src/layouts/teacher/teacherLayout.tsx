import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TeacherSidebar from './teacherSidebar';
import TeacherHeader from './teacherHeader';
import TeacherFooter from './teacherFooter';
import ResponsiveLayout from '@/layouts/responsiveLayout';
import { Drawer } from '@/components/ui';

export default function TeacherLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <ResponsiveLayout>
      <div className="flex h-screen overflow-hidden bg-surface">
        <div className="hidden md:flex">
          <TeacherSidebar />
        </div>

        <Drawer 
          open={isMobileMenuOpen} 
          onClose={() => setIsMobileMenuOpen(false)}
          side="left"
        >
          <div className="h-full" onClick={() => setIsMobileMenuOpen(false)}>
            <TeacherSidebar />
          </div>
        </Drawer>

        <div className="flex flex-1 flex-col overflow-hidden">
          <TeacherHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto bg-surface-muted p-4 md:p-6">
            <Outlet />
          </main>
          <TeacherFooter />
        </div>
      </div>
    </ResponsiveLayout>
  );
}