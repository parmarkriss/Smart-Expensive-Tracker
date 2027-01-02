import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Toast from '../common/Toast';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

// Main authenticated layout wrapping all private pages via React Router's <Outlet />
export default function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { logoutUser } = useAuth();
  const navigate = useNavigate();

  // Single logout handler shared by both Sidebar and Navbar
  function handleLogout() {
    setIsMobileMenuOpen(false);
    logoutUser();
    navigate('/login', { replace: true });
  }

  // Close mobile drawer and reset window scroll cleanly when changing pages
  useEffect(() => {
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-h-screen min-w-0 flex-col lg:ml-64">
        <Navbar
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onLogout={handleLogout}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      <Toast />
    </div>
  );
}
