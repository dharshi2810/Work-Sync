import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { formatDisplayDate, ProgressBar, StatusBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { dashboardService } from '../services/reportService';
import { MemberDashboardData } from '../types';

export function MemberDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardService
      .getMemberDashboard()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load your dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.full_name?.split(' ')[0] || 'Member';
  const metrics = data?.metrics ?? {
    assignedProjects: 0,
    assignedTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    overdueTasks: 0,
    completionPercentage: 0,
  };

  const circumference = 2 * Math.PI * 46; // ~289
  const dashOffset = Math.round(
    circumference - (circumference * Math.min(100, Math.max(0, metrics.completionPercentage))) / 100
  );

  return (
    <AppShell
      title={`Good Morning, ${firstName}`}
      subtitle="Here's your work summary and assigned tasks."
    >
      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          <div className="lg:col-span-5 h-44 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse" />
          <div className="lg:col-span-7 h-44 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse" />
        </div>
      ) : (
        <>
          {/* Top Summary Row: Completion Ring + 4 KPI Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <article className="lg:col-span-5 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-center gap-5">
              <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-light-surface-container-high dark:text-dark-surface-container-high"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="url(#ws-member-ring)"
                    strokeWidth="12"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="ws-member-ring" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#6D28D9" />
                      <stop offset="100%" stopColor="#BE185D" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {metrics.completionPercentage}%
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completion
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Task Completion
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-balance">
                  {metrics.assignedTasks === 0
                    ? 'No tasks assigned to you yet.'
                    : `${metrics.completedTasks} of ${metrics.assignedTasks} assigned tasks completed${
                        metrics.overdueTasks > 0 ? ` (${metrics.overdueTasks} overdue)` : ''
                      }.`}
                </p>
              </div>
            </article>

            <div className="lg:col-span-7 grid grid-cols-2 gap-gutter-md items-stretch">
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Assigned Tasks
                </span>
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.assignedTasks}
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pending
                </span>
                <span className="font-headline text-headline-lg text-warning dark:text-dark-secondary tabular-nums">
                  {metrics.pendingTasks}
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  In Progress
                </span>
                <span className="font-headline text-headline-lg text-brand-violet dark:text-dark-primary tabular-nums">
                  {metrics.inProgressTasks}
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Completed
                </span>
                <span className="font-headline text-headline-lg text-success tabular-nums">
                  {metrics.completedTasks}
                </span>
              </article>
            </div>
          </section>

          {/* Bottom Row: My Projects + Today's Tasks */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* My Projects */}
            <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  My Projects
                </h2>
                <Link
                  to="/projects"
                  className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
                >
                  See all
                </Link>
              </div>

              {data && data.myProjects.length > 0 ? (
                <div className="flex flex-col gap-gutter-md">
                  {data.myProjects.map((project) => (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet transition-colors duration-state-change flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {project.name}
                        </span>
                        <span className="font-label text-label-md text-brand-violet dark:text-dark-primary tabular-nums">
                          {project.progress}%
                        </span>
                      </div>
                      <ProgressBar progress={project.progress} status={project.status} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  You have not been assigned to any projects yet.
                </p>
              )}
            </article>

            {/* Today's Tasks */}
            <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Today&apos;s Tasks
                </h2>
                <Link
                  to="/tasks"
                  className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
                >
                  See all
                </Link>
              </div>

              {data && data.todaysTasks.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm">
                  {data.todaysTasks.map((task) => (
                    <Link
                      key={task.id}
                      to={`/tasks/${task.id}`}
                      className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet transition-colors duration-state-change flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`material-symbols-outlined shrink-0 ${
                            task.status === 'In Progress'
                              ? 'text-brand-violet dark:text-dark-primary'
                              : 'text-light-outline dark:text-dark-outline'
                          }`}
                          style={{ fontSize: 20 }}
                          aria-hidden="true"
                        >
                          radio_button_unchecked
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {task.title}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {task.project?.name || 'Project'} • Due {formatDisplayDate(task.due_date)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={task.status} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  You have no open tasks right now.
                </p>
              )}
            </article>
          </section>
        </>
      )}
    </AppShell>
  );
}
