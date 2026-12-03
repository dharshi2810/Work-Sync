import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '../components/AppShell';
import { Modal } from '../components/Modal';
import {
  formatDisplayDate,
  getInitials,
  PriorityBadge,
  StatusBadge,
} from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { teamService } from '../services/teamService';
import {
  ProjectSummary,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamMemberSummary,
} from '../types';

const taskFormSchema = z.object({
  title: z.string().trim().min(2, 'Task title must be at least 2 characters').max(180),
  description: z.string().trim().max(4000).default(''),
  project_id: z.string().uuid('Please select a project'),
  assignee_id: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  status: z.enum(['Pending', 'In Progress', 'Completed']).default('Pending'),
  due_date: z.string().optional(),
  estimated_hours: z.coerce.number().min(0).max(1000).default(4),
  subtasksText: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskFormSchema>;

export function TasksPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const isManager = user?.role === 'MANAGER';

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [team, setTeam] = useState<TeamMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState(
    searchParams.get('project_id') || 'All Projects'
  );
  const [assigneeFilter, setAssigneeFilter] = useState('All Developers');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [priorityFilter, setPriorityFilter] = useState('All Priority');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register: registerCreate,
    handleSubmit: handleCreateSubmit,
    reset: resetCreate,
    formState: { errors: createErrors, isSubmitting: creating },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      project_id: searchParams.get('project_id') || '',
      assignee_id: '',
      priority: 'Medium',
      status: 'Pending',
      due_date: '',
      estimated_hours: 4,
      subtasksText: '',
    },
  });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: editErrors, isSubmitting: savingEdit },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
  });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await taskService.list({
        search: search || undefined,
        project_id: projectFilter !== 'All Projects' ? projectFilter : undefined,
        assignee_id: assigneeFilter !== 'All Developers' ? assigneeFilter : undefined,
        status: statusFilter !== 'All Status' ? statusFilter : undefined,
        priority: priorityFilter !== 'All Priority' ? priorityFilter : undefined,
      });
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, assigneeFilter, statusFilter, priorityFilter]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    projectService.list().then(setProjects).catch(() => undefined);
    if (isManager) {
      teamService.list().then(setTeam).catch(() => undefined);
    }
  }, [isManager]);

  const onCreateTask = async (values: TaskFormValues) => {
    try {
      const subtasks = values.subtasksText
        ? values.subtasksText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      await taskService.create({
        title: values.title,
        description: values.description,
        project_id: values.project_id,
        assignee_id: values.assignee_id ? values.assignee_id : null,
        priority: values.priority as TaskPriority,
        status: values.status as TaskStatus,
        due_date: values.due_date ? values.due_date : null,
        estimated_hours: values.estimated_hours,
        subtasks,
      });
      showToast('Task created successfully.', 'success');
      resetCreate();
      setCreateOpen(false);
      await loadTasks();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create task.'), 'error');
    }
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    resetEdit({
      title: task.title,
      description: task.description || '',
      project_id: task.project_id,
      assignee_id: task.assignee_id || '',
      priority: task.priority,
      status: task.status,
      due_date: task.due_date ? task.due_date.slice(0, 10) : '',
      estimated_hours: task.estimated_hours ?? 4,
    });
  };

  const onEditTask = async (values: TaskFormValues) => {
    if (!editingTask) return;
    try {
      await taskService.update(editingTask.id, {
        title: values.title,
        description: values.description,
        project_id: values.project_id,
        assignee_id: values.assignee_id ? values.assignee_id : null,
        priority: values.priority as TaskPriority,
        status: values.status as TaskStatus,
        due_date: values.due_date ? values.due_date : null,
        estimated_hours: values.estimated_hours,
      });
      showToast('Task updated successfully.', 'success');
      setEditingTask(null);
      await loadTasks();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update task.'), 'error');
    }
  };

  const confirmDeleteTask = async () => {
    if (!deletingTask) return;
    setDeleting(true);
    try {
      await taskService.remove(deletingTask.id);
      showToast(`Task "${deletingTask.title}" deleted.`, 'info');
      setDeletingTask(null);
      await loadTasks();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete task.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    try {
      const updated = await taskService.updateStatus(taskId, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast(`Task status updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status.'), 'error');
    }
  };

  const hasFilters =
    Boolean(search.trim()) ||
    projectFilter !== 'All Projects' ||
    assigneeFilter !== 'All Developers' ||
    statusFilter !== 'All Status' ||
    priorityFilter !== 'All Priority';

  return (
    <AppShell
      title="Tasks"
      subtitle={
        isManager
          ? 'Create, view, assign, edit and track tasks across projects.'
          : 'View your assigned tasks, filter by status or priority, and update progress.'
      }
      headerActions={
        isManager ? (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-gutter-sm px-4 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              add
            </span>
            <span className="font-label text-label-lg">Create Task</span>
          </button>
        ) : undefined
      }
    >
      {/* Search & Filters */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline"
            style={{ fontSize: 18 }}
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title..."
            className="w-full pl-10 pr-4 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="All Projects">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {isManager && (
            <select
              aria-label="Filter by assigned developer"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="All Developers">All Developers</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option>All Status</option>
            <option>Pending</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option>All Priority</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setProjectFilter('All Projects');
                setAssigneeFilter('All Developers');
                setStatusFilter('All Status');
                setPriorityFilter('All Priority');
              }}
              className="px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {/* Tasks Table */}
      <section>
        <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
          {loading ? (
            <div className="h-56 animate-pulse" />
          ) : tasks.length === 0 ? (
            <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-outline dark:text-dark-outline"
                style={{ fontSize: 36 }}
              >
                task_alt
              </span>
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                No tasks found
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isManager
                  ? 'Create a task and assign it to a team member.'
                  : 'No tasks match your current filters.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Task Title
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Project
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assignee
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Due Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {tasks.map((task) => (
                  <tr
                    key={task.id}
                    className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/tasks/${task.id}`}
                        className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet dark:hover:text-dark-primary"
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {task.project?.name || 'Project'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        <span className="w-7 h-7 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center font-label text-label-sm">
                          {getInitials(task.assignee?.full_name)}
                        </span>
                        {task.assignee?.full_name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="px-4 py-3">
                      {user?.role === 'MEMBER' ? (
                        <select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            handleQuickStatusChange(task.id, e.target.value as TaskStatus)
                          }
                          className="px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      ) : (
                        <StatusBadge status={task.status} />
                      )}
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {formatDisplayDate(task.due_date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/tasks/${task.id}`}
                          aria-label={`View ${task.title}`}
                          title="View task"
                          className="p-1.5 rounded-DEFAULT text-brand-violet dark:text-dark-primary hover:bg-light-primary-container/50"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                            visibility
                          </span>
                        </Link>
                        {isManager && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              aria-label={`Edit ${task.title}`}
                              title="Edit task"
                              className="p-1.5 rounded-DEFAULT text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTask(task)}
                              aria-label={`Delete ${task.title}`}
                              title="Delete task"
                              className="p-1.5 rounded-DEFAULT text-light-error dark:text-dark-error hover:bg-light-error-container/50"
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                                delete
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Create Task Modal (Manager Only) */}
      <Modal open={createOpen} title="Create Task" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateSubmit(onCreateTask)} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Task Title *</label>
            <input
              type="text"
              placeholder="e.g., Implement user authentication"
              {...registerCreate('title')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
            {createErrors.title && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {createErrors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Project *</label>
              <select
                {...registerCreate('project_id')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {createErrors.project_id && (
                <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {createErrors.project_id.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Assigned Developer</label>
              <select
                {...registerCreate('assignee_id')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="">Unassigned</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Status</label>
              <select
                {...registerCreate('status')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Priority</label>
              <select
                {...registerCreate('priority')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Due Date</label>
              <input
                type="date"
                {...registerCreate('due_date')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Est. (hrs)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                {...registerCreate('estimated_hours')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Description</label>
            <textarea
              rows={3}
              placeholder="Provide detailed instructions and acceptance criteria..."
              {...registerCreate('description')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Subtasks (one per line, optional)</label>
            <textarea
              rows={2}
              placeholder="Design schema&#10;Build API endpoint"
              {...registerCreate('subtasksText')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
            />
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-white font-label text-label-md disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Task Modal (Manager Only) */}
      <Modal
        open={Boolean(editingTask)}
        title="Edit Task"
        onClose={() => setEditingTask(null)}
      >
        <form onSubmit={handleEditSubmit(onEditTask)} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Task Title *</label>
            <input
              type="text"
              {...registerEdit('title')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
            {editErrors.title && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {editErrors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Project *</label>
              <select
                {...registerEdit('project_id')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Assigned Developer</label>
              <select
                {...registerEdit('assignee_id')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="">Unassigned</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Status</label>
              <select
                {...registerEdit('status')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Priority</label>
              <select
                {...registerEdit('priority')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Due Date</label>
              <input
                type="date"
                {...registerEdit('due_date')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Est. (hrs)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                {...registerEdit('estimated_hours')}
                className="px-3 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Description</label>
            <textarea
              rows={3}
              {...registerEdit('description')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingTask(null)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-white font-label text-label-md disabled:opacity-60"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Task Modal */}
      <Modal
        open={Boolean(deletingTask)}
        title="Delete Task"
        onClose={() => setDeletingTask(null)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Are you sure you want to delete task{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {deletingTask?.title}
            </strong>
            ? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDeletingTask(null)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={confirmDeleteTask}
              className="px-5 py-2 rounded-md bg-light-error text-white font-label text-label-md disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Delete Task'}
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
