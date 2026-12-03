import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { formatDisplayDate, PriorityBadge, StatusBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { taskService } from '../services/taskService';
import { teamService } from '../services/teamService';
import { TaskItem, TaskStatus, TeamMemberSummary } from '../types';

export function TaskDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isManager = user?.role === 'MANAGER';

  const [task, setTask] = useState<TaskItem | null>(null);
  const [team, setTeam] = useState<TeamMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadTask = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await taskService.getById(id);
      setTask(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load task details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadTask();
  }, [loadTask]);

  useEffect(() => {
    if (isManager) {
      teamService.list().then(setTeam).catch(() => undefined);
    }
  }, [isManager]);

  const handleStatusChange = async (nextStatus: TaskStatus) => {
    if (!id) return;
    setUpdatingStatus(true);
    try {
      const updated = await taskService.updateStatus(id, nextStatus);
      setTask(updated);
      showToast(`Task marked as ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update task status.'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: string, current: boolean) => {
    if (!id) return;
    try {
      await taskService.updateSubtask(id, subtaskId, { is_completed: !current });
      setTask((prev) =>
        prev
          ? {
              ...prev,
              subtasks: (prev.subtasks ?? []).map((st) =>
                st.id === subtaskId ? { ...st, is_completed: !current } : st
              ),
            }
          : prev
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update subtask.'), 'error');
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newSubtaskTitle.trim()) return;
    try {
      const added = await taskService.addSubtask(id, newSubtaskTitle.trim());
      setTask((prev) =>
        prev ? { ...prev, subtasks: [...(prev.subtasks ?? []), added] } : prev
      );
      setNewSubtaskTitle('');
      showToast('Subtask added.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add subtask.'), 'error');
    }
  };

  const handleReassign = async (assigneeId: string) => {
    if (!id) return;
    try {
      const updated = await taskService.update(id, {
        assignee_id: assigneeId || null,
      });
      setTask(updated);
      showToast('Task assignee updated.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to reassign task.'), 'error');
    }
  };

  const handleDeleteTask = async () => {
    if (!id || !window.confirm('Delete this task permanently?')) return;
    try {
      await taskService.remove(id);
      showToast('Task deleted.', 'success');
      navigate('/tasks', { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete task.'), 'error');
    }
  };

  const subtasks = task?.subtasks ?? [];
  const completedSubtasks = subtasks.filter((s) => s.is_completed).length;

  return (
    <AppShell
      title={task?.title || 'Task Details'}
      subtitle={
        task
          ? `${task.project?.name || 'Project'} • Task #${task.task_code}`
          : 'Loading task details...'
      }
      backTo={{ label: 'Back to Tasks', path: '/tasks' }}
      titleBadge={
        task ? (
          <div className="flex items-center gap-gutter-xs">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>
        ) : undefined
      }
      headerActions={
        task ? (
          <div className="flex items-center gap-gutter-sm">
            {isManager && (
              <button
                type="button"
                onClick={handleDeleteTask}
                className="px-3 py-2 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              disabled={updatingStatus || task.status === 'Completed'}
              onClick={() => handleStatusChange('Completed')}
              className="inline-flex items-center gap-gutter-sm px-4 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change disabled:opacity-50"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                check
              </span>
              <span className="font-label text-label-lg">
                {task.status === 'Completed' ? 'Completed' : 'Mark Complete'}
              </span>
            </button>
          </div>
        ) : undefined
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
        task && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Left Content */}
            <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Description
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty whitespace-pre-line">
                  {task.description || 'No description provided for this task.'}
                </p>
              </article>

              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Subtasks ({completedSubtasks} / {subtasks.length})
                </h2>

                {subtasks.length > 0 ? (
                  <div className="flex flex-col gap-gutter-sm">
                    {subtasks.map((subtask) => (
                      <label
                        key={subtask.id}
                        className="flex items-center gap-gutter-md p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={subtask.is_completed}
                          onChange={() => handleToggleSubtask(subtask.id, subtask.is_completed)}
                          className="rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                        />
                        <span
                          className={`font-body text-body-md ${
                            subtask.is_completed
                              ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {subtask.title}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No subtasks created for this task yet.
                  </p>
                )}

                {isManager && (
                  <form onSubmit={handleAddSubtask} className="flex gap-gutter-sm pt-gutter-xs">
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Add a subtask..."
                      className="flex-1 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-md bg-brand-violet text-white font-label text-label-sm"
                    >
                      Add
                    </button>
                  </form>
                )}
              </article>
            </div>

            {/* Right Metadata */}
            <aside className="lg:col-span-4 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Task Details
              </h2>
              <div className="flex flex-col gap-gutter-md divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                <div className="flex items-center justify-between pt-gutter-xs gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </span>
                  <select
                    aria-label="Update task status"
                    disabled={updatingStatus}
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                    className="px-2.5 py-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="flex items-center justify-between pt-gutter-md gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assignee
                  </span>
                  {isManager && team.length > 0 ? (
                    <select
                      aria-label="Change task assignee"
                      value={task.assignee_id || ''}
                      onChange={(e) => handleReassign(e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
                    >
                      <option value="">Unassigned</option>
                      {team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {task.assignee?.full_name || 'Unassigned'}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Project
                  </span>
                  <Link
                    to={`/projects/${task.project_id}`}
                    className="font-title text-title-md text-brand-violet dark:text-dark-primary hover:underline"
                  >
                    {task.project?.name || 'Project'}
                  </Link>
                </div>

                <div className="flex items-center justify-between pt-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Due Date
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatDisplayDate(task.due_date)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Estimate
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {task.estimated_hours}h
                  </span>
                </div>
              </div>
            </aside>
          </section>
        )
      )}
    </AppShell>
  );
}
