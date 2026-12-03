import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { Modal } from '../components/Modal';
import { formatDisplayDate, getInitials, StatusBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { teamService } from '../services/teamService';
import { ProjectDetail, ProjectStatus, TeamMemberSummary } from '../types';

export function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isManager = user?.role === 'MANAGER';

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [allTeam, setAllTeam] = useState<TeamMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<ProjectStatus>('In Progress');
  const [editDueDate, setEditDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');

  const loadProject = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const detail = await projectService.getById(id);
      setProject(detail);
      setEditName(detail.name);
      setEditDesc(detail.description);
      setEditStatus(detail.status);
      setEditDueDate(detail.due_date || '');
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load project details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (!isManager) return;
    teamService
      .list()
      .then((members) => setAllTeam(members))
      .catch(() => undefined);
  }, [isManager]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !editName.trim()) return;
    setSaving(true);
    try {
      const updated = await projectService.update(id, {
        name: editName.trim(),
        description: editDesc.trim(),
        status: editStatus,
        due_date: editDueDate || null,
      });
      setProject(updated);
      setEditOpen(false);
      showToast('Project updated successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update project.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this project and its tasks?')) {
      return;
    }
    try {
      await projectService.remove(id);
      showToast('Project deleted.', 'success');
      navigate('/projects', { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete project.'), 'error');
    }
  };

  const handleAssignMember = async () => {
    if (!id || !selectedMemberId) return;
    try {
      const updated = await projectService.addMember(id, selectedMemberId);
      setProject(updated);
      setSelectedMemberId('');
      showToast('Member added to project.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add member.'), 'error');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!id) return;
    try {
      const updated = await projectService.removeMember(id, memberId);
      setProject(updated);
      showToast('Member removed from project.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove member.'), 'error');
    }
  };

  const assignedIds = new Set((project?.members ?? []).map((m) => m.member?.id));
  const availableMembers = allTeam.filter((m) => !assignedIds.has(m.id));

  return (
    <AppShell
      title={project?.name || 'Project Details'}
      subtitle={project?.description || 'Project workspace and milestones.'}
      backTo={{ label: 'Back to Projects', path: '/projects' }}
      titleBadge={project ? <StatusBadge status={project.status} /> : undefined}
      headerActions={
        isManager && project ? (
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-brand-violet"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDeleteProject}
              className="px-3 py-2 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md"
            >
              Delete
            </button>
            <Link
              to={`/tasks?project_id=${project.id}`}
              className="inline-flex items-center gap-gutter-sm px-4 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                add
              </span>
              <span className="font-label text-label-lg">Add Task</span>
            </Link>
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
        project && (
          <>
            {/* Project Metrics Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Completion
                </span>
                <span className="font-headline text-headline-lg text-brand-violet dark:text-dark-primary tabular-nums">
                  {project.progress}%
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tasks Done
                </span>
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {project.completed_tasks} / {project.total_tasks}
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Target Deadline
                </span>
                <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatDisplayDate(project.due_date)}
                </span>
              </article>
              <article className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Team Assigned
                </span>
                <span className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {project.members.length}
                </span>
              </article>
            </section>

            {/* Main Split: Tasks + Assigned Team */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              <div className="lg:col-span-8 flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Project Tasks
                </h2>
                <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
                  {project.tasks.length > 0 ? (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                          <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Task
                          </th>
                          <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Assignee
                          </th>
                          <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Status
                          </th>
                          <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Due Date
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                        {project.tasks.map((task) => (
                          <tr
                            key={task.id}
                            className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                          >
                            <td className="px-4 py-3.5">
                              <Link
                                to={`/tasks/${task.id}`}
                                className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-brand-violet dark:hover:text-dark-primary"
                              >
                                {task.title}
                              </Link>
                            </td>
                            <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {task.assignee?.full_name || 'Unassigned'}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={task.status} />
                            </td>
                            <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {formatDisplayDate(task.due_date)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="p-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No tasks visible in this project yet.
                    </p>
                  )}
                </div>
              </div>

              <aside className="lg:col-span-4 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Assigned Team
                </h2>

                {isManager && availableMembers.length > 0 && (
                  <div className="flex items-center gap-gutter-xs">
                    <select
                      aria-label="Select member to assign"
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                    >
                      <option value="">Add team member...</option>
                      {availableMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedMemberId}
                      onClick={handleAssignMember}
                      className="px-3 py-2 rounded-md bg-brand-violet text-white font-label text-label-sm disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-gutter-sm">
                  {project.members.map((pm) => (
                    <div key={pm.id} className="flex items-center justify-between py-2 gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <span className="w-8 h-8 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                          {getInitials(pm.member?.full_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {pm.member?.full_name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {pm.member?.job_title || pm.project_role}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <span className="font-label text-label-md text-brand-violet dark:text-dark-primary tabular-nums">
                          {pm.task_count} tasks
                        </span>
                        {isManager && pm.member?.id !== project.owner_id && (
                          <button
                            type="button"
                            aria-label={`Remove ${pm.member?.full_name}`}
                            onClick={() => handleRemoveMember(pm.member.id)}
                            className="p-1 rounded text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                              close
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </aside>
            </section>
          </>
        )
      )}

      {/* Edit Project Modal */}
      <Modal open={editOpen} title="Edit Project" onClose={() => setEditOpen(false)}>
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Project Name</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Description</label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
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
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </div>
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-white font-label text-label-md"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
