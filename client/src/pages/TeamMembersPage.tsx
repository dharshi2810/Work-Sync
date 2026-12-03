import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AppShell } from '../components/AppShell';
import { Modal } from '../components/Modal';
import { getInitials } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { teamService } from '../services/teamService';
import { TeamMemberSummary, UserRole } from '../types';

const createMemberSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Initial password must be at least 6 characters'),
  role: z.enum(['MANAGER', 'MEMBER']).default('MEMBER'),
  job_title: z.string().trim().min(2, 'Job title is required').max(80),
  department: z.string().trim().min(2, 'Department is required').max(80),
});

type CreateMemberForm = z.infer<typeof createMemberSchema>;

export function TeamMembersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [members, setMembers] = useState<TeamMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberSummary | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('MEMBER');
  const [editTitle, setEditTitle] = useState('');
  const [editDept, setEditDept] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateMemberForm>({
    resolver: zodResolver(createMemberSchema),
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      role: 'MEMBER',
      job_title: 'Full-Stack Engineer',
      department: 'Product Engineering',
    },
  });

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await teamService.list({
        search: search || undefined,
        role: roleFilter !== 'All Roles' ? roleFilter : undefined,
      });
      setMembers(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load team members.'));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const onCreateMember = async (values: CreateMemberForm) => {
    try {
      await teamService.create(values);
      showToast(`${values.full_name} added to your team.`, 'success');
      reset();
      setCreateOpen(false);
      await loadMembers();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create member.'), 'error');
    }
  };

  const openEdit = (member: TeamMemberSummary) => {
    setEditingMember(member);
    setEditName(member.full_name);
    setEditRole(member.role);
    setEditTitle(member.job_title);
    setEditDept(member.department);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingEdit(true);
    try {
      await teamService.update(editingMember.id, {
        full_name: editName.trim(),
        role: editRole,
        job_title: editTitle.trim(),
        department: editDept.trim(),
      });
      showToast('Member updated successfully.', 'success');
      setEditingMember(null);
      await loadMembers();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update member.'), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (member: TeamMemberSummary) => {
    if (member.id === user?.id) {
      showToast('You cannot remove your own manager account.', 'error');
      return;
    }
    if (!window.confirm(`Remove ${member.full_name} from WorkSync?`)) return;
    try {
      await teamService.remove(member.id);
      showToast(`${member.full_name} removed.`, 'info');
      await loadMembers();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove member.'), 'error');
    }
  };

  const completionBadge = (rate: number) => {
    if (rate >= 70) return 'bg-success-container text-on-success-container';
    if (rate >= 50) return 'bg-info-container text-on-info-container';
    return 'bg-warning-container text-on-warning-container';
  };

  return (
    <AppShell
      title="Team Members"
      subtitle="Manage project members and their roles."
      headerActions={
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-gutter-sm px-4 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
            add
          </span>
          <span className="font-label text-label-lg">Add Member</span>
        </button>
      }
    >
      {/* Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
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
            placeholder="Search members..."
            className="w-full pl-10 pr-4 py-2.5 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
          />
        </div>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
        >
          <option>All Roles</option>
          <option>Manager</option>
          <option>Member</option>
        </select>
      </section>

      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {/* Members Table */}
      <section>
        <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
          {loading ? (
            <div className="h-56 animate-pulse" />
          ) : members.length === 0 ? (
            <div className="p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No team members match your filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Member
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Projects
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tasks
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completion
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="w-8 h-8 rounded-full bg-info-container text-on-info-container inline-flex items-center justify-center font-label text-label-md shrink-0">
                          {getInitials(member.full_name)}
                        </span>
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {member.full_name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {member.role === 'MANAGER' ? 'Manager' : 'Member'}
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {member.projects_count}
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {member.tasks_count}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-md tabular-nums ${completionBadge(
                          member.completion_rate
                        )}`}
                      >
                        {member.completion_rate}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => openEdit(member)}
                          aria-label={`Edit ${member.full_name}`}
                          className="p-1.5 rounded-DEFAULT text-brand-violet dark:text-dark-primary hover:bg-light-primary-container/50"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          disabled={member.id === user?.id}
                          aria-label={`Remove ${member.full_name}`}
                          className="p-1.5 rounded-DEFAULT text-light-error dark:text-dark-error hover:bg-light-error-container/50 disabled:opacity-30"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Add Member Modal */}
      <Modal open={createOpen} title="Add Team Member" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleSubmit(onCreateMember)} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Full Name</label>
            <input
              type="text"
              placeholder="e.g., Priya Sharma"
              {...register('full_name')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
            {errors.full_name && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {errors.full_name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Work Email</label>
            <input
              type="email"
              placeholder="priya@worksync.com"
              {...register('email')}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
            {errors.email && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Initial Password</label>
              <input
                type="password"
                placeholder="Min 6 characters"
                {...register('password')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
              {errors.password && (
                <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Role</label>
              <select
                {...register('role')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="MEMBER">Member</option>
                <option value="MANAGER">Manager</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Job Title</label>
              <input
                type="text"
                {...register('job_title')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Department</label>
              <input
                type="text"
                {...register('department')}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </div>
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
              disabled={isSubmitting}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-white font-label text-label-md disabled:opacity-60"
            >
              {isSubmitting ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Member Modal */}
      <Modal
        open={Boolean(editingMember)}
        title="Edit Team Member"
        onClose={() => setEditingMember(null)}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Full Name</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                <option value="MEMBER">Member</option>
                <option value="MANAGER">Manager</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md">Job Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md">Department</label>
            <input
              type="text"
              value={editDept}
              onChange={(e) => setEditDept(e.target.value)}
              className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-white font-label text-label-md"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
