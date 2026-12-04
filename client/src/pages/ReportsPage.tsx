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
  getInitials,
  ProgressBar,
  StatusBadge,
} from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { reportService } from '../services/reportService';
import { ReportsData } from '../types';

type ReportTab = 'progress' | 'tasks' | 'team';

const BAR_COLORS = ['#6D28D9', '#4338CA', '#047857', '#BE185D'];

export function ReportsPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'MANAGER';

  const [timeframe, setTimeframe] = useState('This Month');
  const [activeTab, setActiveTab] = useState<ReportTab>('progress');
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    reportService
      .getReports(timeframe)
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load reports.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [timeframe]);

  const tabClass = (selected: boolean) =>
    selected
      ? 'px-4 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
      : 'px-4 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet';

  const donutData = data
    ? [
        { name: 'Completed', value: data.taskStatus.completed, color: '#7C3AED' },
        { name: 'In Progress', value: data.taskStatus.inProgress, color: '#4338CA' },
        { name: 'Pending', value: data.taskStatus.pending, color: '#EC4899' },
      ].filter((d) => d.value > 0)
    : [];

  const summary = data?.summary;

  return (
    <AppShell
      title="Reports"
      subtitle="Project and team performance insights."
      headerActions={
        <select
          aria-label="Timeframe"
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value)}
          className="px-3.5 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option>This Month</option>
          <option>Last Quarter</option>
          <option>Year to Date</option>
        </select>
      }
    >
      {/* Tabs */}
      <div role="tablist" aria-label="Report categories" className="flex flex-wrap items-center gap-gutter-sm">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'progress'}
          onClick={() => setActiveTab('progress')}
          className={tabClass(activeTab === 'progress')}
        >
          <span className="font-label text-label-md">Project Progress</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tasks'}
          onClick={() => setActiveTab('tasks')}
          className={tabClass(activeTab === 'tasks')}
        >
          <span className="font-label text-label-md">Task Analysis</span>
        </button>
        {isManager && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'team'}
            onClick={() => setActiveTab('team')}
            className={tabClass(activeTab === 'team')}
          >
            <span className="font-label text-label-md">Team Performance</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
              />
            ))}
          </div>
          <div className="h-64 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse" />
        </div>
      ) : (
        data &&
        summary && (
          <>
            {/* A. Performance Summary */}
            <section aria-label="Performance Summary" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Projects
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      folder
                    </span>
                  </span>
                </div>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {summary.totalProjects}
                </p>
              </article>

              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Avg Completion
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-info-container text-on-info-container inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      trending_up
                    </span>
                  </span>
                </div>
                <p className="font-headline text-headline-md text-brand-violet dark:text-dark-primary tabular-nums">
                  {summary.averageProjectCompletion}%
                </p>
              </article>

              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Tasks
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      task_alt
                    </span>
                  </span>
                </div>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {summary.totalTasks}
                </p>
              </article>

              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completed Tasks
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      check_circle
                    </span>
                  </span>
                </div>
                <p className="font-headline text-headline-md text-success tabular-nums">
                  {summary.completedTasks}
                </p>
              </article>

              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Pending Tasks
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      schedule
                    </span>
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="font-headline text-headline-md text-warning dark:text-dark-secondary tabular-nums">
                    {summary.pendingTasks}
                  </p>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    ({summary.inProgressTasks} active)
                  </span>
                </div>
              </article>

              <article className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completion Rate
                  </span>
                  <span className="w-7 h-7 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-brand-violet dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      donut_large
                    </span>
                  </span>
                </div>
                <p className="font-headline text-headline-md text-brand-violet dark:text-dark-primary tabular-nums">
                  {summary.overallCompletionRate}%
                </p>
              </article>
            </section>

            {/* Primary Tab Visualization */}
            {activeTab === 'progress' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Project Progress Bar Chart */}
                <article className="lg:col-span-7 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Project Progress
                    </h2>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {data.projectProgress.length} projects
                    </span>
                  </div>
                  {data.projectProgress.length > 0 ? (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.projectProgress} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="progress" radius={[8, 8, 0, 0]} maxBarSize={44}>
                            {data.projectProgress.map((item, idx) => (
                              <Cell key={item.id} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No project progress data available yet.
                    </p>
                  )}
                </article>

                {/* Task Status Donut */}
                <article className="lg:col-span-5 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Task Status
                    </h2>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {timeframe}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
                    <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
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
                            innerRadius={48}
                            outerRadius={66}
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
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {data.taskStatus.total}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Total Tasks
                        </span>
                      </div>
                    </div>
                    <div className="w-full flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-violet" />
                          Completed
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {data.taskStatus.completed} ({data.taskStatus.completedPct}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <span className="w-2.5 h-2.5 rounded-full bg-info" />
                          In Progress
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {data.taskStatus.inProgress} ({data.taskStatus.inProgressPct}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-pink" />
                          Pending
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {data.taskStatus.pending} ({data.taskStatus.pendingPct}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              </section>
            )}

            {activeTab === 'tasks' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-4">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Tasks by Priority
                  </h2>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.priorityBreakdown}>
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={52}>
                          <Cell fill="#BE185D" />
                          <Cell fill="#B45309" />
                          <Cell fill="#4338CA" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </article>
                <article className="lg:col-span-6 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Project Completion Bars
                  </h2>
                  <div className="flex flex-col gap-3">
                    {data.projectProgress.map((p) => (
                      <div key={p.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            to={`/projects/${p.id}`}
                            className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet truncate"
                          >
                            {p.name}
                          </Link>
                          <StatusBadge status={p.status} />
                        </div>
                        <ProgressBar progress={p.progress} status={p.status} />
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {/* B. Project Performance Breakdown (shown on progress & tasks tabs) */}
            {activeTab !== 'team' && (
              <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Project Performance Breakdown
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Task distribution and completion rate across active workspace projects.
                    </p>
                  </div>
                  <Link
                    to="/projects"
                    className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline shrink-0"
                  >
                    View all projects
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Project Name
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Project Owner
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Total
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Completed
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Pending
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-44">
                          Completion %
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {data.projectProgress.length > 0 ? (
                        data.projectProgress.map((project) => (
                          <tr
                            key={project.id}
                            className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60 transition-colors"
                          >
                            <td className="px-4 py-2.5 font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                              <Link to={`/projects/${project.id}`} className="hover:text-brand-violet">
                                {project.name}
                              </Link>
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {project.owner_name || 'Unassigned'}
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-light-on-surface dark:text-dark-on-surface">
                              {project.total_tasks}
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-success">
                              {project.completed_tasks}
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-warning dark:text-dark-secondary">
                              {project.pending_tasks}
                            </td>
                            <td className="px-4 py-2.5 w-44">
                              <ProgressBar progress={project.progress} status={project.status} />
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={project.status} />
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={7}
                            className="px-4 py-6 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          >
                            No projects found in your workspace.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* C. Team Performance (Manager view: visible on progress & team tabs) */}
            {isManager && activeTab !== 'tasks' && (
              <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Team Performance
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Assigned workload and task completion rates per workspace member.
                    </p>
                  </div>
                  <Link
                    to="/team"
                    className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline shrink-0"
                  >
                    Manage team
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Member Name
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Assigned Tasks
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Completed Tasks
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          Pending Tasks
                        </th>
                        <th className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-52">
                          Completion Rate
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {data.teamPerformance.length > 0 ? (
                        data.teamPerformance.map((member) => (
                          <tr
                            key={member.id}
                            className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60 transition-colors"
                          >
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                  {getInitials(member.full_name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                                    {member.full_name}
                                  </p>
                                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                    {member.job_title}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-light-on-surface dark:text-dark-on-surface">
                              {member.tasks_count}
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-success">
                              {member.completed_tasks_count}
                            </td>
                            <td className="px-4 py-2.5 font-body text-body-sm tabular-nums text-right text-warning dark:text-dark-secondary">
                              {member.pending_tasks_count}
                            </td>
                            <td className="px-4 py-2.5 w-52">
                              <ProgressBar progress={member.completion_rate} />
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-6 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          >
                            No team task performance metrics available yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* D & E: Recent Project Activity + Upcoming Deadlines (Balanced 2-Column Grid) */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {/* D. Recent Project Activity */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        history
                      </span>
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Recent Project Activity
                    </h2>
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Latest updates
                  </span>
                </div>

                {data.recentActivities.length > 0 ? (
                  <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.recentActivities.map((act) => (
                      <div
                        key={act.id}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center shrink-0 mt-0.5">
                            <span
                              className="material-symbols-outlined text-brand-violet dark:text-dark-primary"
                              style={{ fontSize: 14 }}
                            >
                              bolt
                            </span>
                          </span>
                          <div className="min-w-0">
                            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                              <span className="font-semibold">
                                {act.actor?.full_name || 'Team Member'}
                              </span>{' '}
                              {act.action}
                            </p>
                            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {act.project?.name || act.entity_title || 'WorkSync Workspace'}
                            </p>
                          </div>
                        </div>
                        <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                          {formatRelativeTime(act.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No recent project activity recorded yet.
                  </p>
                )}
              </article>

              {/* E. Upcoming Deadlines */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-DEFAULT bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        event_upcoming
                      </span>
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Upcoming Deadlines
                    </h2>
                  </div>
                  <Link
                    to="/calendar"
                    className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline"
                  >
                    Open calendar
                  </Link>
                </div>

                {data.upcomingDeadlines.length > 0 ? (
                  <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.upcomingDeadlines.map((item) => (
                      <div
                        key={`${item.kind}-${item.id}`}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <Link
                            to={item.kind === 'project' ? `/projects/${item.id}` : `/tasks/${item.id}`}
                            className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet truncate block"
                          >
                            {item.title}
                          </Link>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {item.kind === 'project' ? 'Project' : item.project_name || 'Task'}
                            {item.responsible_member ? ` • ${item.responsible_member}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-label text-label-sm tabular-nums ${
                              item.is_overdue
                                ? 'text-light-error dark:text-dark-error font-semibold'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {formatDisplayDate(item.due_date)}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No upcoming deadlines scheduled.
                  </p>
                )}
              </article>
            </section>
          </>
        )
      )}
    </AppShell>
  );
}
