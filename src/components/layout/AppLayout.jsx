import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ChatbotWidget from '../chatbot/ChatbotWidget';
import Toast from '../common/Toast';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

// Main authenticated layout wrapping all private pages via React Router's <Outlet />
export default function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  // Scroll the main content area back to the top whenever the user changes pages
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex h-full min-w-0 flex-1 flex-col lg:ml-64">
        <Navbar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      <Toast />
      <ChatbotWidget />
    </div>
  );
}
