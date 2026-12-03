import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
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

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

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
    await logout();
    navigate('/login', { replace: true });
  };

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
      ? 'flex items-center gap-gutter-md px-3 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
      : 'flex items-center gap-gutter-md px-3 py-2.5 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change';

  return (
    <div className="min-h-screen flex bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-state-change">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-dark-surface-dim/50 z-30 md:hidden"
        />
      )}

      {/* Continuous App Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen ${
          collapsed ? 'w-20' : 'w-64'
        } bg-light-surface-container-low dark:bg-dark-surface border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between p-gutter-md transition-all duration-surface-enter ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-gutter-lg overflow-y-auto">
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
            <Link to="/dashboard" className="flex items-center gap-gutter-sm min-w-0">
              <WorkSyncLogo size={34} />
              {!collapsed && (
                <div className="min-w-0">
                  <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    WorkSync
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    Project Management
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label="Collapse sidebar"
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                menu_open
              </span>
            </button>
          </div>

          <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
                title={collapsed ? item.label : undefined}
              >
                <span className="material-symbols-outlined shrink-0" style={{ fontSize: 20 }}>
                  {item.icon}
                </span>
                {!collapsed && <span className="font-label text-label-lg">{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Utility Section */}
        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              isActive
                ? 'flex items-center gap-gutter-md px-3 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
                : 'flex items-center gap-gutter-md px-3 py-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change'
            }
            title={collapsed ? 'Profile' : undefined}
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 20 }}>
              person
            </span>
            {!collapsed && <span className="font-label text-label-lg">Profile</span>}
          </NavLink>
          <NavLink
            to="/help"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              isActive
                ? 'flex items-center gap-gutter-md px-3 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
                : 'flex items-center gap-gutter-md px-3 py-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change'
            }
            title={collapsed ? 'Help' : undefined}
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 20 }}>
              help
            </span>
            {!collapsed && <span className="font-label text-label-lg">Help</span>}
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className="flex items-center gap-gutter-md px-3 py-2 rounded-md text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/30 transition-colors duration-state-change text-left"
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: 20 }}>
              logout
            </span>
            {!collapsed && <span className="font-label text-label-lg">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 md:p-5 lg:p-6 flex flex-col gap-4 md:gap-5">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                menu
              </span>
            </button>
            {backTo && (
              <Link
                to={backTo.path}
                aria-label={backTo.label}
                className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-brand-violet transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  arrow_back
                </span>
              </Link>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  {title}
                </h1>
                {titleBadge}
              </div>
              {subtitle && (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm relative">
            {/* Notifications Bell */}
            <div className="relative">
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

            {headerActions}

            <Link
              to="/profile"
              aria-label="User Profile"
              title={`${user?.full_name} (${user?.role})`}
              className="w-9 h-9 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0"
            >
              <span className="font-label text-label-md">{getInitials(user?.full_name)}</span>
            </Link>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
