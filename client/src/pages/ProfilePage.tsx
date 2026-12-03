import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { formatRelativeTime, getInitials } from '../components/StatusBadges';
import { getApiErrorMessage } from '../services/api';
import { profileService, ProfileSummaryResponse } from '../services/profileService';

export function ProfilePage() {
  const [data, setData] = useState<ProfileSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    profileService
      .getProfile()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load profile.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Profile"
      subtitle="Your workspace identity, workload summary, and recent activity."
      headerActions={
        <Link
          to="/settings"
          className="px-4 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
        >
          <span className="font-label text-label-lg">Edit Settings</span>
        </Link>
      }
    >
      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse" />
      ) : (
        data && (
          <>
            {/* Profile Hero Card */}
            <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-lg">
              <div className="flex items-center gap-gutter-lg">
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="font-display text-display-lg">
                    {getInitials(data.profile.full_name)}
                  </span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {data.profile.full_name}
                    </h2>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                      {data.profile.job_title}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                      {data.profile.role}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {data.profile.email} • {data.profile.department}
                  </p>
                </div>
              </div>
            </section>

            {/* Stats & Activity */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              <div className="lg:col-span-4 grid grid-cols-1 gap-gutter-md">
                <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Active Projects
                  </span>
                  <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {data.stats.activeProjects}
                  </span>
                </article>
                <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assigned Tasks
                  </span>
                  <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {data.stats.assignedTasks}
                  </span>
                </article>
                <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completion Rate
                  </span>
                  <span className="font-headline text-headline-lg text-brand-violet dark:text-dark-primary tabular-nums">
                    {data.stats.completionRate}%
                  </span>
                </article>
              </div>

              <article className="lg:col-span-8 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Recent Activity
                </h2>
                {data.recentActivities.length > 0 ? (
                  <div className="flex flex-col gap-gutter-md divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.recentActivities.map((act) => (
                      <div
                        key={act.id}
                        className="pt-gutter-md first:pt-0 flex items-center justify-between gap-gutter-md"
                      >
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {act.action}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {act.project?.name || act.entity_title || 'WorkSync Workspace'}
                          </p>
                        </div>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                          {formatRelativeTime(act.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No activity recorded yet.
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
