import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import {
  formatDisplayDate,
  formatRelativeTime,
  ProgressBar,
  StatusBadge,
} from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { dashboardService } from '../services/reportService';
import { ManagerDashboardData } from '../types';

export function ManagerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ManagerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardService
      .getManagerDashboard()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.full_name?.split(' ')[0] || 'Manager';

  const metrics = data?.metrics ?? {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    overdueTasks: 0,
    completionPercentage: 0,
  };

  const totalForPct = metrics.totalTasks || 1;
  const pct = (val: number) => `${((val / totalForPct) * 100).toFixed(1)}%`;

  const donutData = [
    { name: 'Completed', value: metrics.completedTasks, color: '#7C3AED' },
    { name: 'In Progress', value: metrics.inProgressTasks, color: '#4338CA' },
    { name: 'Pending', value: metrics.pendingTasks, color: '#047857' },
    { name: 'Overdue', value: metrics.overdueTasks, color: '#EC4899' },
  ].filter((d) => d.value > 0);

  const barData = [
    { name: 'Pending', count: metrics.pendingTasks, fill: '#4338CA' },
    { name: 'In Progress', count: metrics.inProgressTasks, fill: '#6D28D9' },
    { name: 'Completed', count: metrics.completedTasks, fill: '#BE185D' },
  ];

  return (
    <AppShell
      title={`Good Morning, ${firstName}`}
      subtitle="Here's the latest overview of your projects and team progress."
      headerActions={
        <Link
          to="/projects"
          className="hidden sm:inline-flex items-center gap-gutter-xs px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet transition-colors duration-state-change"
        >
          <span className="font-label text-label-md">Manage Projects</span>
        </Link>
      }
    >
      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Top 5 KPI Metric Cards */}
          <section
            aria-label="Key metrics"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch"
          >
            <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Projects
                </span>
                <span className="w-8 h-8 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary flex items-center justify-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    folder
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.totalProjects}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
                  Active
                </span>
              </div>
            </article>

            <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Tasks
                </span>
                <span className="w-8 h-8 rounded-DEFAULT bg-info-container text-on-info-container flex items-center justify-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    task_alt
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.totalTasks}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm tabular-nums">
                  {metrics.pendingTasks} pending
                </span>
              </div>
            </article>

            <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Completed
                </span>
                <span className="w-8 h-8 rounded-DEFAULT bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    check_circle
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.completedTasks}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
                  {metrics.completionPercentage}%
                </span>
              </div>
            </article>

            <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  In Progress
                </span>
                <span className="w-8 h-8 rounded-DEFAULT bg-warning-container text-on-warning-container flex items-center justify-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    schedule
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.inProgressTasks}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm tabular-nums">
                  {metrics.totalTasks > 0 ? pct(metrics.inProgressTasks) : '0%'}
                </span>
              </div>
            </article>

            <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Overdue
                </span>
                <span className="w-8 h-8 rounded-DEFAULT bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    warning
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {metrics.overdueTasks}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm tabular-nums">
                  {metrics.totalTasks > 0 ? pct(metrics.overdueTasks) : '0%'}
                </span>
              </div>
            </article>
          </section>

          {/* Middle Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Project Completion Overview Donut */}
            <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Project Completion Overview
                </h2>
                <Link
                  to="/reports"
                  className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
                >
                  View report
                </Link>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2">
                <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          donutData.length > 0
                            ? donutData
                            : [{ name: 'No tasks', value: 1, color: '#E4DDF5' }]
                        }
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={72}
                        paddingAngle={donutData.length > 1 ? 3 : 0}
                        stroke="none"
                      >
                        {(donutData.length > 0
                          ? donutData
                          : [{ name: 'No tasks', value: 1, color: '#E4DDF5' }]
                        ).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {metrics.completionPercentage}%
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Overall Progress
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-md w-full sm:w-auto">
                  <div className="flex items-center justify-between gap-gutter-lg">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="w-3 h-3 rounded-full bg-brand-violet" />
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        Completed
                      </span>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {metrics.completedTasks} ({metrics.totalTasks > 0 ? pct(metrics.completedTasks) : '0%'})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-lg">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="w-3 h-3 rounded-full bg-info" />
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        In Progress
                      </span>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {metrics.inProgressTasks} ({metrics.totalTasks > 0 ? pct(metrics.inProgressTasks) : '0%'})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-lg">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="w-3 h-3 rounded-full bg-brand-pink" />
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        Overdue
                      </span>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {metrics.overdueTasks} ({metrics.totalTasks > 0 ? pct(metrics.overdueTasks) : '0%'})
                    </span>
                  </div>
                </div>
              </div>
            </article>

            {/* Task Status Distribution Bar Chart */}
            <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Task Status Distribution
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {metrics.totalTasks} Total
                </span>
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(109, 40, 217, 0.08)' }} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                      {barData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          {/* Active Projects Table */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Active Projects
              </h2>
              <Link
                to="/projects"
                className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
              >
                View all projects
              </Link>
            </div>

            <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
              {data && data.activeProjects.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Project Name
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Progress
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Due Date
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.activeProjects.map((project) => (
                      <tr
                        key={project.id}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                      >
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/projects/${project.id}`}
                            className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet dark:hover:text-dark-primary"
                          >
                            {project.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 w-56">
                          <ProgressBar progress={project.progress} status={project.status} />
                        </td>
                        <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {formatDisplayDate(project.due_date)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={project.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    No projects yet
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Create your first project to start tracking tasks and team progress.
                  </p>
                  <Link
                    to="/projects"
                    className="mt-2 px-4 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary font-label text-label-md"
                  >
                    Create Project
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Team Workload, Upcoming Deadlines & Recent Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <article className="lg:col-span-4 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Team Workload
                </h2>
                <Link
                  to="/team"
                  className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
                >
                  Team
                </Link>
              </div>
              {data && data.teamWorkload.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm">
                  {data.teamWorkload.slice(0, 5).map((member) => (
                    <div key={member.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {member.full_name}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {member.completed_tasks_count}/{member.tasks_count} tasks
                        </span>
                      </div>
                      <ProgressBar progress={member.completion_rate} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No team workload data yet.
                </p>
              )}
            </article>

            <article className="lg:col-span-4 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Upcoming Deadlines
                </h2>
                <Link
                  to="/calendar"
                  className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
                >
                  Calendar
                </Link>
              </div>
              {data && data.upcomingDeadlines.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm">
                  {data.upcomingDeadlines.map((task) => (
                    <Link
                      key={task.id}
                      to={`/tasks/${task.id}`}
                      className="p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet transition-colors flex items-center justify-between gap-gutter-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {task.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {task.project?.name || 'Project'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-label text-label-sm tabular-nums ${
                          task.is_overdue
                            ? 'text-light-error dark:text-dark-error'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {formatDisplayDate(task.due_date)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No upcoming task deadlines.
                </p>
              )}
            </article>

            <article className="lg:col-span-4 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Recent Activity
              </h2>
              {data && data.recentActivities.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {data.recentActivities.slice(0, 5).map((act) => (
                    <div key={act.id} className="pt-2 first:pt-0 flex items-start justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {act.action}
                        </p>
                        <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {act.actor?.full_name || 'Workspace'}
                        </p>
                      </div>
                      <span className="shrink-0 font-body text-label-sm text-light-outline dark:text-dark-outline tabular-nums">
                        {formatRelativeTime(act.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No recent activity recorded yet.
                </p>
              )}
            </article>
          </section>
        </>
      )}
    </AppShell>
  );
}
