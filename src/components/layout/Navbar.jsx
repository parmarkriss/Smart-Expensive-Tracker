import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Info,
  LogOut,
  Menu,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { useTheme } from '../../context/ThemeContext';
import { formatRelativeTime } from '../../utils/formatters';

// Map each route path to its page heading shown in the top navbar
const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/budgets': 'Budget Management',
  '/savings-planner': 'Savings Planner',
  '/analytics': 'Analytics & Reports',
  '/insights': 'Smart Insights',
  '/settings': 'Profile & Settings',
};

export default function Navbar({ onOpenMobileMenu, onLogout }) {
  const location = useLocation();
  const { currentUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    currency,
    setCurrency,
    notifications,
    unreadCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
  } = useFinance();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const pageTitle = PAGE_TITLES[location.pathname] || 'SmartExpense';

  // Close notifications dropdown when clicking outside of it
  useEffect(() => {
    function handleOutsideClick(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:gap-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="shrink-0 rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 sm:p-2 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
            {pageTitle}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
            Welcome back, {currentUser?.name?.split(' ')[0] || 'User'}
          </p>
        </div>
      </div>

      {/* Right side actions: Currency switcher, Dark Mode toggle, Notifications, Logout */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Currency selector */}
        <div
          className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          role="group"
          aria-label="Select currency"
        >
          <button
            type="button"
            onClick={() => setCurrency('INR')}
            aria-label="Indian Rupee (INR)"
            className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold transition sm:px-2.5 ${
              currency === 'INR'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span className="sm:hidden">₹</span>
            <span className="hidden sm:inline">₹ INR</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            aria-label="US Dollar (USD)"
            className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold transition sm:px-2.5 ${
              currency === 'USD'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span className="sm:hidden">$</span>
            <span className="hidden sm:inline">$ USD</span>
          </button>
        </div>

        {/* Light / Dark mode button */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-9 sm:w-9"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-9 sm:w-9"
            aria-label="Open notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="fixed top-[4.25rem] right-3 left-3 z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:absolute sm:top-auto sm:right-0 sm:left-auto sm:mt-2 sm:w-80">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Notifications
                </h3>
                {notifications.length > 0 && (
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsAsRead}
                        className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        title="Mark all as read"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Read all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                      title="Clear notifications"
                      aria-label="Clear notifications"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No notifications yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.map((item) => {
                      const isAlert =
                        item.level === 'danger' || item.level === 'warning';
                      return (
                        <li
                          key={item.id}
                          onClick={() => markNotificationAsRead(item.id)}
                          className={`flex cursor-pointer gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            item.read ? 'opacity-70' : 'bg-indigo-50/30 dark:bg-indigo-500/5'
                          }`}
                        >
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              item.level === 'danger'
                                ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                                : item.level === 'warning'
                                ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                                : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                            }`}
                          >
                            {isAlert ? (
                              <AlertTriangle className="h-4 w-4" />
                            ) : (
                              <Info className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                {item.title}
                              </p>
                              <span className="shrink-0 text-[10px] text-slate-400">
                                {formatRelativeTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {item.message}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Accessible logout button visible on mobile, tablet, and desktop */}
        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          title="Log out"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/30 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 sm:h-9 sm:w-9 md:w-auto md:gap-1.5 md:px-3"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="hidden text-xs font-semibold md:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}
