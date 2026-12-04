import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { getInitials } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { Theme, useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { profileService } from '../services/profileService';

type SettingsSection = 'profile' | 'security' | 'notifications' | 'appearance';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [section, setSection] = useState<SettingsSection>('profile');

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [jobTitle, setJobTitle] = useState(user?.job_title || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [notifEnabled, setNotifEnabled] = useState(user?.notifications_enabled ?? true);
  const [digestEnabled, setDigestEnabled] = useState(user?.email_digest_enabled ?? true);
  const [savingNotif, setSavingNotif] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Full name is required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await profileService.updateProfile({
        full_name: fullName.trim(),
        job_title: jobTitle.trim(),
        department: department.trim(),
      });
      setUser(updated);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await profileService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNotif(true);
    try {
      const updated = await profileService.updateProfile({
        notifications_enabled: notifEnabled,
        email_digest_enabled: digestEnabled,
      });
      setUser(updated);
      showToast('Notification preferences saved.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save notification preferences.'), 'error');
    } finally {
      setSavingNotif(false);
    }
  };

  const handleThemeSelect = async (nextTheme: Theme) => {
    setTheme(nextTheme);
    try {
      const updated = await profileService.updateProfile({ theme_preference: nextTheme });
      setUser(updated);
      showToast(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} theme.`, 'info');
    } catch {
      // Theme still persisted in localStorage
    }
  };

  const subNavClass = (active: boolean) =>
    active
      ? 'flex items-center gap-2.5 px-3 py-2.5 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-left w-full transition-colors'
      : 'flex items-center gap-2.5 px-3 py-2.5 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left w-full transition-colors';

  const isManager = user?.role === 'MANAGER';

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your account and application preferences."
      hideHeaderThemeButton
    >
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* A. Left Navigation Panel */}
        <aside className="lg:col-span-3 flex flex-col gap-3">
          <nav
            aria-label="Settings sections"
            className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-1"
          >
            <button
              type="button"
              onClick={() => setSection('profile')}
              className={subNavClass(section === 'profile')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                person
              </span>
              <span className="font-label text-label-md">Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('security')}
              className={subNavClass(section === 'security')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                shield
              </span>
              <span className="font-label text-label-md">Security</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('notifications')}
              className={subNavClass(section === 'notifications')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                notifications
              </span>
              <span className="font-label text-label-md">Notifications</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('appearance')}
              className={subNavClass(section === 'appearance')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                palette
              </span>
              <span className="font-label text-label-md">Appearance</span>
            </button>
          </nav>

          {/* Compact Account Summary Card inside left rail */}
          <div className="p-3.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0">
                <span className="font-title text-body-md font-semibold">
                  {getInitials(user?.full_name)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {user?.full_name}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {user?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Account Role
                </span>
                <span className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                  {isManager ? 'Manager' : 'Member'}
                </span>
              </div>
              {user?.department && (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Department
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {user.department}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Theme
                </span>
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Alerts
                </span>
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {notifEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* B. Main Settings Content Area */}
        <article className="lg:col-span-9 p-4 md:p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-4">
          {section === 'profile' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0">
                    <span className="font-headline text-title-lg">
                      {getInitials(user?.full_name)}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Profile Settings
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Update your display name, role title, and department details.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm self-start sm:self-center">
                  {isManager ? 'Workspace Manager' : 'Workspace Member'}
                </span>
              </div>

              <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="full-name"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Full Name
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="email"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="job-title"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Job Title
                    </label>
                    <input
                      id="job-title"
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="department"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Department
                    </label>
                    <input
                      id="department"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>

                  <div className="md:col-span-2 flex flex-col gap-1.5">
                    <label
                      htmlFor="role"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Role (Managed by Administrator)
                    </label>
                    <input
                      id="role"
                      type="text"
                      disabled
                      value={isManager ? 'Manager' : 'Member'}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md opacity-75 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change disabled:opacity-60"
                  >
                    <span className="font-label text-label-lg">
                      {savingProfile ? 'Updating...' : 'Update Profile'}
                    </span>
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'security' && (
            <>
              <div className="pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Security &amp; Password
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Review your signed-in session and keep your account password secure.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Signed-In Account
                  </p>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                    {user?.email}
                  </p>
                </div>
                <div className="p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Authentication Provider
                  </p>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    Supabase Auth ({isManager ? 'Manager Access' : 'Member Access'})
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 flex flex-col gap-1.5">
                    <label
                      htmlFor="current-password"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Current Password
                    </label>
                    <input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="new-password"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      New Password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="confirm-password"
                      className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Use at least 6 characters for your new password.
                  </p>
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-5 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 shrink-0"
                  >
                    <span className="font-label text-label-lg">
                      {savingPassword ? 'Updating...' : 'Change Password'}
                    </span>
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'notifications' && (
            <>
              <div className="pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Notification Preferences
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Control how WorkSync alerts you about task updates and upcoming deadlines.
                </p>
              </div>

              <form onSubmit={handleSaveNotifications} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="flex items-start justify-between gap-3 p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-brand-violet transition-colors">
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        In-App Task Notifications
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Receive alerts when tasks are assigned or status changes.
                      </span>
                      <span className="font-label text-label-sm text-brand-violet dark:text-dark-primary mt-1">
                        {notifEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifEnabled}
                      onChange={(e) => setNotifEnabled(e.target.checked)}
                      className="mt-1 rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                    />
                  </label>

                  <label className="flex items-start justify-between gap-3 p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-brand-violet transition-colors">
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Weekly Deadline Digest
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Summary of upcoming project due dates and milestones.
                      </span>
                      <span className="font-label text-label-sm text-brand-violet dark:text-dark-primary mt-1">
                        {digestEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={digestEnabled}
                      onChange={(e) => setDigestEnabled(e.target.checked)}
                      className="mt-1 rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-end pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="submit"
                    disabled={savingNotif}
                    className="px-5 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
                  >
                    <span className="font-label text-label-lg">
                      {savingNotif ? 'Saving...' : 'Save Preferences'}
                    </span>
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'appearance' && (
            <>
              <div className="pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Appearance
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Choose your preferred WorkSync workspace theme. Changes apply immediately and sync to your profile.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label
                  className={`flex flex-col gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                    theme === 'light'
                      ? 'bg-light-primary-container/35 dark:bg-dark-primary-container/25 border-brand-violet'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span className="material-symbols-outlined text-warning" style={{ fontSize: 20 }}>
                        light_mode
                      </span>
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Light Theme
                      </span>
                    </span>
                    <input
                      type="radio"
                      name="ws-theme"
                      value="light"
                      checked={theme === 'light'}
                      onChange={() => handleThemeSelect('light')}
                      className="text-brand-violet focus:ring-brand-violet"
                    />
                  </div>
                  <div className="p-3 rounded-md bg-[#F7F5FF] border border-[#E4DDF5] flex flex-col gap-1.5">
                    <div className="h-2 w-20 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]" />
                    <div className="h-2 w-full rounded-full bg-[#E4DDF5]" />
                    <div className="h-2 w-2/3 rounded-full bg-[#ECE8FA]" />
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Bright lavender surfaces designed for daytime clarity.
                  </span>
                </label>

                <label
                  className={`flex flex-col gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                    theme === 'dark'
                      ? 'bg-light-primary-container/35 dark:bg-dark-primary-container/25 border-brand-violet'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="material-symbols-outlined text-brand-violet dark:text-dark-primary"
                        style={{ fontSize: 20 }}
                      >
                        dark_mode
                      </span>
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Dark Theme
                      </span>
                    </span>
                    <input
                      type="radio"
                      name="ws-theme"
                      value="dark"
                      checked={theme === 'dark'}
                      onChange={() => handleThemeSelect('dark')}
                      className="text-brand-violet focus:ring-brand-violet"
                    />
                  </div>
                  <div className="p-3 rounded-md bg-[#110F1D] border border-[#2D2744] flex flex-col gap-1.5">
                    <div className="h-2 w-20 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]" />
                    <div className="h-2 w-full rounded-full bg-[#241F38]" />
                    <div className="h-2 w-2/3 rounded-full bg-[#1B172B]" />
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Low-glare deep violet surfaces for comfortable focus in low light.
                  </span>
                </label>
              </div>
            </>
          )}
        </article>
      </section>
    </AppShell>
  );
}
