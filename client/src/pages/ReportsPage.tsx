import { useEffect, useState } from 'react';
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
import { ProgressBar, StatusBadge } from '../components/StatusBadges';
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
        <div className="h-72 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse" />
      ) : (
        data && (
          <>
            {activeTab === 'progress' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
                {/* Project Progress Bar Chart */}
                <article className="lg:col-span-7 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-lg">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Project Progress
                  </h2>
                  {data.projectProgress.length > 0 ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.projectProgress} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="progress" radius={[8, 8, 0, 0]} maxBarSize={48}>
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
                <article className="lg:col-span-5 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-gutter-lg">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Task Status
                  </h2>
                  <div className="flex flex-col items-center gap-gutter-lg">
                    <div className="relative w-44 h-44 flex items-center justify-center">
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
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {data.taskStatus.total}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Total Tasks
                        </span>
                      </div>
                    </div>
                    <div className="w-full flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-violet" />
                          Completed
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {data.taskStatus.completed} ({data.taskStatus.completedPct}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <span className="w-2.5 h-2.5 rounded-full bg-info" />
                          In Progress
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {data.taskStatus.inProgress} ({data.taskStatus.inProgressPct}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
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
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
                <article className="lg:col-span-6 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Tasks by Priority
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.priorityBreakdown}>
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#9CA6B5' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={56}>
                          <Cell fill="#BE185D" />
                          <Cell fill="#B45309" />
                          <Cell fill="#4338CA" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </article>
                <article className="lg:col-span-6 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Project Breakdown
                  </h2>
                  <div className="flex flex-col gap-gutter-md">
                    {data.projectProgress.map((p) => (
                      <div key={p.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-title text-title-md">{p.name}</span>
                          <StatusBadge status={p.status} />
                        </div>
                        <ProgressBar progress={p.progress} status={p.status} />
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {activeTab === 'team' && isManager && (
              <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                      <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Member
                      </th>
                      <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Title
                      </th>
                      <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Tasks Completed
                      </th>
                      <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Completion Rate
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.teamPerformance.map((member) => (
                      <tr key={member.id}>
                        <td className="px-4 py-3.5 font-title text-title-md">{member.full_name}</td>
                        <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {member.job_title}
                        </td>
                        <td className="px-4 py-3.5 font-body text-body-md tabular-nums">
                          {member.completed_tasks_count} / {member.tasks_count}
                        </td>
                        <td className="px-4 py-3.5 w-56">
                          <ProgressBar progress={member.completion_rate} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )
      )}
    </AppShell>
  );
}
