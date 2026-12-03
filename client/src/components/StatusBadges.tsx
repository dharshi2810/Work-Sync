import { ProjectStatus, TaskPriority, TaskStatus } from '../types';

export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return 'No due date';
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoStr: string): string {
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDisplayDate(isoStr.slice(0, 10));
}

export function getInitials(name?: string | null): string {
  if (!name) return 'WS';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function StatusBadge({ status }: { status: ProjectStatus | TaskStatus | string }) {
  const style =
    status === 'Completed'
      ? 'bg-success-container text-on-success-container'
      : status === 'In Progress'
        ? 'bg-info-container text-on-info-container'
        : status === 'On Hold'
          ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
          : 'bg-warning-container text-on-warning-container';

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-md ${style}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority | string }) {
  const style =
    priority === 'High'
      ? 'bg-light-error-container text-light-on-error-container'
      : priority === 'Medium'
        ? 'bg-warning-container text-on-warning-container'
        : 'bg-info-container text-on-info-container';

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-md ${style}`}>
      {priority}
    </span>
  );
}

export function ProgressBar({ progress, status }: { progress: number; status?: string }) {
  const clamped = Math.max(0, Math.min(100, progress));
  const fillClass =
    status === 'Completed' || clamped === 100
      ? 'bg-success'
      : 'bg-gradient-to-r from-brand-violet to-brand-pink';

  return (
    <div className="flex items-center gap-gutter-sm">
      <div className="flex-1 h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${fillClass}`} style={{ width: `${clamped}%` }} />
      </div>
      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}
