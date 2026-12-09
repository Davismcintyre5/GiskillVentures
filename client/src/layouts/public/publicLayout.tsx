import { Outlet } from 'react-router-dom';
import ResponsiveLayout from '@/layouts/responsiveLayout';
import PublicHeader from './publicHeader';
import PublicFooter from './publicFooter';

export const PublicLayout = () => {
  return (
    <ResponsiveLayout>
      <div className="flex min-h-screen flex-col">
        <PublicHeader />
        <main className="flex-1">
          <Outlet />
        </main>
        <PublicFooter />
      </div>
    </ResponsiveLayout>
  );
};

export default PublicLayout;