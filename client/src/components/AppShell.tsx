import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationService } from '../services/notificationService';
import { NotificationItem } from '../types';
import { formatRelativeTime, getInitials } from './StatusBadges';
import { WorkSyncLogo } from './WorkSyncLogo';

interface AppShellProps {
  title: string;
  subtitle?: string;
  backTo?: { label: string; path: string };
  titleBadge?: React.ReactNode;
  headerActions?: React.ReactNode;
  hideHeaderThemeButton?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  backTo,
  titleBadge,
  headerActions,
  hideHeaderThemeButton = false,
  children,
}: AppShellProps) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const sidebarRef = useRef<HTMLElement | null>(null);
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    notificationService
      .list()
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, []);

  // Automatically close drawer whenever route changes
  useEffect(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Close drawer or notifications on Escape key
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (notifOpen) setNotifOpen(false);
        if (menuOpen) {
          setMenuOpen(false);
          menuToggleRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen, notifOpen]);

  // Close sidebar or notifications when clicking outside
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(target) &&
        !menuToggleRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [menuOpen, notifOpen]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.is_read) {
      notificationService.markRead(item.id).catch(() => undefined);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
    }
    setNotifOpen(false);
    if (item.related_task_id) {
      navigate(`/tasks/${item.related_task_id}`);
    } else if (item.related_project_id) {
      navigate(`/projects/${item.related_project_id}`);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  const primaryNav = [
    { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', managerOnly: false },
    { to: '/projects', icon: 'folder', label: 'Projects', managerOnly: false },
    { to: '/tasks', icon: 'check_circle', label: 'Tasks', managerOnly: false },
    { to: '/team', icon: 'group', label: 'Team Members', managerOnly: true },
    { to: '/reports', icon: 'bar_chart', label: 'Reports', managerOnly: false },
    { to: '/calendar', icon: 'calendar_month', label: 'Calendar', managerOnly: false },
    { to: '/settings', icon: 'settings', label: 'Settings', managerOnly: false },
  ].filter((item) => !item.managerOnly || user?.role === 'MANAGER');

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex items-center gap-3 px-3 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
      : 'flex items-center gap-3 px-3 py-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change';

  return (
    <div className="min-h-screen flex bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-state-change">
      {/* Click-outside backdrop only rendered while drawer is open */}
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 bg-dark-surface-dim/40 backdrop-blur-[1px] z-30 transition-opacity duration-200"
        />
      )}

      {/* Collapsible Slide-Over Navigation Drawer */}
      <aside
        ref={sidebarRef}
        id="worksync-sidebar"
        aria-label="Workspace navigation"
        aria-hidden={!menuOpen}
        className={`fixed top-3 left-3 z-40 w-64 max-h-[calc(100vh-24px)] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col overflow-y-auto p-3.5 transition-transform duration-200 ease-out ${
          menuOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-[120%] pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-gutter-sm px-1 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <Link
            to="/dashboard"
            onClick={closeMenu}
            className="flex items-center gap-gutter-sm min-w-0"
          >
            <WorkSyncLogo size={32} />
            <div className="min-w-0">
              <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                WorkSync
              </p>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Project Management
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              close
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex flex-col gap-1 py-2.5">
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeMenu}
              className={navLinkClass}
              tabIndex={menuOpen ? 0 : -1}
            >
              <span className="material-symbols-outlined shrink-0" style={{ fontSize: 19 }}>
                {item.icon}
              </span>
              <span className="font-label text-label-md">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Utility Actions directly below primary navigation */}
        <div className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <NavLink
            to="/profile"
            onClick={closeMenu}
            tabIndex={menuOpen ? 0 : -1}
            className={navLinkClass}
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 19 }}>
              person
            </span>
            <span className="font-label text-label-md">Profile</span>
          </NavLink>
          <NavLink
            to="/help"
            onClick={closeMenu}
            tabIndex={menuOpen ? 0 : -1}
            className={navLinkClass}
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 19 }}>
              help
            </span>
            <span className="font-label text-label-md">Help</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            tabIndex={menuOpen ? 0 : -1}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/30 transition-colors duration-state-change text-left"
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 19 }}>
              logout
            </span>
            <span className="font-label text-label-md">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 md:p-5 lg:p-6 flex flex-col gap-4 md:gap-5">
        <header className="flex flex-col gap-3">
          {/* Top Brand & Global Controls Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                ref={menuToggleRef}
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="worksync-sidebar"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-brand-violet transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  {menuOpen ? 'menu_open' : 'menu'}
                </span>
              </button>
              <Link
                to="/dashboard"
                aria-label="WorkSync Dashboard"
                className="inline-flex items-center gap-2.5 shrink-0 group focus:outline-none"
              >
                <WorkSyncLogo size={44} withContainer />
                <span className="font-headline font-bold text-[22px] sm:text-[24px] leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface group-hover:text-brand-violet transition-colors">
                  WorkSync
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-gutter-sm relative shrink-0">
              {/* Notifications Bell */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-pink text-white font-label text-[10px] flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-md z-50 flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        You have no notifications yet.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                        {notifications.slice(0, 8).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotificationClick(item)}
                            className={`text-left p-2.5 rounded-md border transition-colors ${
                              item.is_read
                                ? 'border-transparent hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                                : 'border-brand-violet/20 bg-light-primary-container/30 dark:bg-dark-primary-container/20'
                            }`}
                          >
                            <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                              {item.title}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                              {item.message}
                            </p>
                            <p className="font-body text-label-sm text-light-outline dark:text-dark-outline mt-1">
                              {formatRelativeTime(item.created_at)}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!hideHeaderThemeButton && (
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle Light or Dark theme"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    {isDark ? 'light_mode' : 'dark_mode'}
                  </span>
                </button>
              )}

              <Link
                to="/profile"
                aria-label="User Profile"
                title={`${user?.full_name} (${user?.role})`}
                className="w-9 h-9 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0"
              >
                <span className="font-label text-label-md">{getInitials(user?.full_name)}</span>
              </Link>
            </div>
          </div>

          {/* Current Page Detail Row directly below WorkSync logo */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div className="flex items-center gap-2.5 min-w-0">
              {backTo ? (
                <Link
                  to={backTo.path}
                  aria-label={backTo.label}
                  title={backTo.label}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-brand-violet transition-colors duration-state-change shrink-0"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 17 }}>
                    arrow_back
                  </span>
                </Link>
              ) : (
                location.pathname !== '/dashboard' && (
                  <button
                    type="button"
                    onClick={() =>
                      window.history.length > 1 ? navigate(-1) : navigate('/dashboard')
                    }
                    aria-label="Go back"
                    title="Go back"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-brand-violet transition-colors duration-state-change shrink-0"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 17 }}>
                      arrow_back
                    </span>
                  </button>
                )
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-title text-[16px] sm:text-[18px] leading-snug font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {title}
                  </h1>
                  {titleBadge}
                </div>
                {subtitle && (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
