import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '../components/AppShell';
import { Modal } from '../components/Modal';
import { formatDisplayDate, ProgressBar, StatusBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { teamService } from '../services/teamService';
import { ProjectStatus, ProjectSummary, TeamMemberSummary } from '../types';

const projectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
  description: z.string().trim().max(2000).default(''),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'On Hold']).default('In Progress'),
  due_date: z.string().optional(),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

export function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isManager = user?.role === 'MANAGER';

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [team, setTeam] = useState<TeamMemberSummary[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(null);
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register: registerCreate,
    handleSubmit: handleCreateSubmit,
    reset: resetCreate,
    formState: { errors: createErrors, isSubmitting: creating },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      status: 'In Progress',
      due_date: '',
    },
  });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: editErrors, isSubmitting: savingEdit },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
  });

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.list({
        search: search || undefined,
        status: statusFilter !== 'All Status' ? statusFilter : undefined,
      });
      setProjects(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!isManager) return;
    teamService
      .list()
      .then((members) => setTeam(members))
      .catch(() => undefined);
  }, [isManager]);

  const toggleMemberSelection = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const onCreateProject = async (values: ProjectFormValues) => {
    try {
      await projectService.create({
        name: values.name,
        description: values.description,
        status: values.status as ProjectStatus,
        due_date: values.due_date ? values.due_date : null,
        memberIds: selectedMembers,
      });
      showToast('Project created successfully.', 'success');
      resetCreate();
      setSelectedMembers([]);
      setCreateOpen(false);
      await loadProjects();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create project.'), 'error');
    }
  };

  const openEditModal = (project: ProjectSummary) => {
    setEditingProject(project);
    resetEdit({
      name: project.name,
      description: project.description || '',
      status: project.status,
      due_date: project.due_date ? project.due_date.slice(0, 10) : '',
    });
  };

  const onEditProject = async (values: ProjectFormValues) => {
    if (!editingProject) return;
    try {
      await projectService.update(editingProject.id, {
        name: values.name,
        description: values.description,
        status: values.status as ProjectStatus,
        due_date: values.due_date ? values.due_date : null,
      });
      showToast('Project updated successfully.', 'success');
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update project.'), 'error');
    }
  };

  const confirmDeleteProject = async () => {
    if (!deletingProject) return;
    setDeleting(true);
    try {
      await projectService.remove(deletingProject.id);
      showToast(`Project "${deletingProject.name}" deleted.`, 'info');
      setDeletingProject(null);
      await loadProjects();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete project.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'All Status';

  return (
    <AppShell
      title="Projects"
      subtitle={
        isManager
          ? 'Create, view, edit, and track all workspace projects.'
          : 'View projects assigned to you and track progress.'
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
            <span className="font-label text-label-lg">Create Project</span>
          </button>
        ) : undefined
      }
    >
      {/* Search & Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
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
            placeholder="Search projects by name or description..."
            className="w-full pl-10 pr-4 py-2.5 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
          />
        </div>
        <div className="flex items-center gap-gutter-sm">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
          >
            <option>All Status</option>
            <option>In Progress</option>
            <option>Pending</option>
            <option>Completed</option>
            <option>On Hold</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All Status');
              }}
              className="px-3 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet"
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

      {loading ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
            />
          ))}
        </section>
      ) : projects.length === 0 ? (
        <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-light-outline dark:text-dark-outline"
            style={{ fontSize: 36 }}
          >
            folder_open
          </span>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            No projects found
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isManager
              ? 'Create a project to organize tasks, deadlines, and team members.'
              : 'You have not been assigned to any matching projects yet.'}
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {projects.map((project) => (
            <article
              key={project.id}
              className="p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:border-brand-violet dark:hover:border-dark-primary transition-colors duration-state-change flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet dark:hover:text-dark-primary truncate block"
                  >
                    {project.name}
                  </Link>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-2">
                    {project.description || 'No description provided.'}
                  </p>
                </div>
                <StatusBadge status={project.status} />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Progress
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {project.completed_tasks}/{project.total_tasks} tasks
                  </span>
                </div>
                <ProgressBar progress={project.progress} status={project.status} />
              </div>

              <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1 font-body text-body-sm">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                      group
                    </span>
                    {project.member_count} Members
                  </span>
                  <span className="inline-flex items-center gap-1 font-body text-body-sm tabular-nums">
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                      calendar_month
                    </span>
                    {formatDisplayDate(project.due_date)}
                  </span>
                </div>

                {/* View / Edit / Delete Project Options */}
                <div className="flex items-center gap-1">
                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT text-brand-violet dark:text-dark-primary hover:bg-light-primary-container/60 dark:hover:bg-dark-primary-container/40 font-label text-label-sm transition-colors"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      visibility
                    </span>
                    View
                  </Link>
                  {isManager && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        aria-label={`Edit ${project.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-sm transition-colors"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                          edit
                        </span>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        aria-label={`Delete ${project.name}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-DEFAULT text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/30 font-label text-label-sm transition-colors"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                          delete
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Create Project Modal (Manager Only) */}
      <Modal open={createOpen} title="Create New Project" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateSubmit(onCreateProject)} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Project Name *
            </label>
            <input
              type="text"
              placeholder="e.g., Hospital Management System"
              {...registerCreate('name')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
            {createErrors.name && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {createErrors.name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Describe the project scope and goals..."
              {...registerCreate('description')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Status
              </label>
              <select
                {...registerCreate('status')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
              >
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Target Due Date
              </label>
              <input
                type="date"
                {...registerCreate('due_date')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
          </div>

          {team.length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Assign Team Members
              </span>
              <div className="max-h-36 overflow-y-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant p-2 flex flex-col gap-1">
                {team
                  .filter((m) => m.id !== user?.id)
                  .map((member) => (
                    <label
                      key={member.id}
                      className="flex items-center gap-gutter-sm p-1.5 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.id)}
                        onChange={() => toggleMemberSelection(member.id)}
                        className="rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                      />
                      <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                        {member.full_name} ({member.job_title})
                      </span>
                    </label>
                  ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary font-label text-label-md shadow-sm disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Modal (Manager Only) */}
      <Modal
        open={Boolean(editingProject)}
        title="Edit Project"
        onClose={() => setEditingProject(null)}
      >
        <form onSubmit={handleEditSubmit(onEditProject)} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Project Name *</label>
            <input
              type="text"
              {...registerEdit('name')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
            {editErrors.name && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {editErrors.name.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Description</label>
            <textarea
              rows={3}
              {...registerEdit('description')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Status</label>
              <select
                {...registerEdit('status')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Due Date</label>
              <input
                type="date"
                {...registerEdit('due_date')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </div>
          </div>
          <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingProject(null)}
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

      {/* Confirm Delete Project Modal */}
      <Modal
        open={Boolean(deletingProject)}
        title="Delete Project"
        onClose={() => setDeletingProject(null)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Are you sure you want to delete{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {deletingProject?.name}
            </strong>
            ? All tasks inside this project will also be deleted. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDeletingProject(null)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={confirmDeleteProject}
              className="px-5 py-2 rounded-md bg-light-error text-white font-label text-label-md disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Delete Project'}
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
