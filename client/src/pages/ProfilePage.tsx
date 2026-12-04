import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import {
  formatDisplayDate,
  formatRelativeTime,
  getInitials,
  ProgressBar,
  StatusBadge,
} from '../components/StatusBadges';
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

  const profile = data?.profile;
  const details = data?.details;
  const stats = data?.stats;
  const assignedProjects = data?.assignedProjects ?? [];
  const recentTasks = data?.recentTasks ?? [];
  const recentActivities = data?.recentActivities ?? [];
  const isManager = profile?.role === 'MANAGER';

  return (
    <AppShell
      title="Profile"
      subtitle="Your workspace identity, workload summary, and recent activity."
      headerActions={
        <Link
          to="/settings"
          className="inline-flex items-center gap-gutter-xs px-4 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
            edit
          </span>
          <span className="font-label text-label-md">Edit Settings</span>
        </Link>
      }
    >
      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
            />
          ))}
        </div>
      ) : (
        profile &&
        stats && (
          <>
            {/* Compact Profile Summary Header */}
            <section className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={`${profile.full_name} profile`}
                    className="w-14 h-14 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0">
                    <span className="font-headline text-title-lg">
                      {getInitials(profile.full_name)}
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {profile.full_name}
                    </h2>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                      {isManager ? 'Manager' : 'Member'}
                    </span>
                    {profile.job_title && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                        {profile.job_title}
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 truncate">
                    {profile.email}
                    {profile.department ? ` • ${profile.department}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="material-symbols-outlined text-brand-violet dark:text-dark-primary" style={{ fontSize: 16 }}>
                    verified_user
                  </span>
                  {isManager ? 'Workspace Manager Account' : 'Team Member Account'}
                </span>
              </div>
            </section>

            {/* Two-Column Desktop / Single-Column Mobile Profile Sections */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {/* 1. Personal Information */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        person
                      </span>
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Personal Information
                    </h2>
                  </div>
                  <Link
                    to="/settings"
                    className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline"
                  >
                    Edit
                  </Link>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 content-start">
                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        badge
                      </span>
                      Full Name
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {profile.full_name}
                    </dd>
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        mail
                      </span>
                      Email Address
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5 break-all">
                      {profile.email}
                    </dd>
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        call
                      </span>
                      Phone Number
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {details?.phone || (
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        photo_camera
                      </span>
                      Profile Photo
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {profile.avatar_url ? 'Custom photo set' : 'Initials avatar'}
                    </dd>
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        admin_panel_settings
                      </span>
                      Account Role
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {isManager ? 'Manager' : 'Member'}
                    </dd>
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        work
                      </span>
                      Designation
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {profile.job_title || (
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="sm:col-span-2 p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <dt className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        apartment
                      </span>
                      Department
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {profile.department || (
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </article>

              {/* 2. Work Information */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-DEFAULT bg-info-container text-on-info-container inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        task_alt
                      </span>
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Work Information
                    </h2>
                  </div>
                  <Link
                    to="/tasks"
                    className="font-label text-label-sm text-brand-violet dark:text-dark-primary hover:underline"
                  >
                    View tasks
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isManager ? 'Owned Projects' : 'Assigned Projects'}
                    </p>
                    <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                      {stats.activeProjects}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Total Tasks
                    </p>
                    <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                      {stats.assignedTasks}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Completed
                    </p>
                    <p className="font-headline text-headline-md text-success tabular-nums mt-0.5">
                      {stats.completedTasks}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Pending
                    </p>
                    <p className="font-headline text-headline-md text-warning dark:text-dark-secondary tabular-nums mt-0.5">
                      {stats.pendingTasks ?? 0}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      In Progress
                    </p>
                    <p className="font-headline text-headline-md text-brand-violet dark:text-dark-primary tabular-nums mt-0.5">
                      {stats.inProgressTasks ?? 0}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Completion
                    </p>
                    <p className="font-headline text-headline-md text-brand-violet dark:text-dark-primary tabular-nums mt-0.5">
                      {stats.completionRate}%
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Task Completion Rate
                    </span>
                  </div>
                  <ProgressBar progress={stats.completionRate} />
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isManager ? 'Projects Managed' : 'Assigned Projects'}
                  </span>
                  {assignedProjects.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {assignedProjects.map((project) => (
                        <Link
                          key={project.id}
                          to={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet font-body text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors"
                        >
                          <span className="material-symbols-outlined text-brand-violet dark:text-dark-primary" style={{ fontSize: 15 }}>
                            folder
                          </span>
                          <span>{project.name}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No projects assigned yet.
                    </p>
                  )}
                </div>
              </article>

              {/* 3. Professional Information */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-DEFAULT bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        workspace_premium
                      </span>
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Professional Information
                    </h2>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 flex-1">
                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <p className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        psychology
                      </span>
                      Skills
                    </p>
                    {details?.skills && details.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {details.skills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        Not provided
                      </p>
                    )}
                  </div>

                  <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex-1">
                    <p className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                        notes
                      </span>
                      Biography
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {details?.bio || (
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          No biography added yet.
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <p className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                          history_edu
                        </span>
                        Experience
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {details?.experience || (
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Not provided
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <p className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                          calendar_today
                        </span>
                        Member Since
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5 tabular-nums">
                        {details?.memberSince
                          ? formatDisplayDate(details.memberSince)
                          : 'Not available'}
                      </p>
                    </div>
                  </div>
                </div>
              </article>

              {/* 4. Recent Activity */}
              <article className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3 h-full">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="w-8 h-8 rounded-DEFAULT bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                      history
                    </span>
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Recent Activity
                  </h2>
                </div>

                {recentTasks.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Recent Tasks
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {recentTasks.slice(0, 3).map((task) => (
                        <Link
                          key={task.id}
                          to={`/tasks/${task.id}`}
                          className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                              {task.title}
                            </p>
                            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {task.project_name || 'Workspace'}
                            </p>
                          </div>
                          <StatusBadge status={task.status} />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Account &amp; Workspace Logs
                  </span>
                  {recentActivities.length > 0 ? (
                    <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {recentActivities.slice(0, 5).map((act) => (
                        <div
                          key={act.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className="material-symbols-outlined text-brand-violet dark:text-dark-primary mt-0.5 shrink-0"
                              style={{ fontSize: 16 }}
                            >
                              bolt
                            </span>
                            <div className="min-w-0">
                              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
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
                      No activity recorded yet.
                    </p>
                  )}
                </div>
              </article>
            </section>
          </>
        )
      )}
    </AppShell>
  );
}
