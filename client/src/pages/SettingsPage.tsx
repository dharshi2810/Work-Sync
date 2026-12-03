import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { getInitials } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { Theme, useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { profileService } from '../services/profileService';

type SettingsSection = 'profile' | 'security' | 'notifications';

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
      ? 'flex items-center gap-gutter-sm px-3.5 py-2.5 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-left'
      : 'flex items-center gap-gutter-sm px-3.5 py-2.5 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left';

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your account and application preferences."
      hideHeaderThemeButton
    >
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Settings Sub-nav */}
        <nav
          aria-label="Settings sections"
          className="lg:col-span-3 p-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-xs"
        >
          <button
            type="button"
            onClick={() => setSection('profile')}
            className={subNavClass(section === 'profile')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              person
            </span>
            <span className="font-label text-label-lg">Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('security')}
            className={subNavClass(section === 'security')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              shield
            </span>
            <span className="font-label text-label-lg">Security</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('notifications')}
            className={subNavClass(section === 'notifications')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              notifications
            </span>
            <span className="font-label text-label-lg">Notifications</span>
          </button>
        </nav>

        {/* Main Active Settings Card */}
        <article className="lg:col-span-5 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-lg">
          {section === 'profile' && (
            <>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Profile Settings
              </h2>

              <div className="flex items-center gap-gutter-md">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="font-headline text-headline-lg">
                    {getInitials(user?.full_name)}
                  </span>
                </div>
                <div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {user?.full_name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {user?.role === 'MANAGER' ? 'Workspace Manager' : 'Workspace Member'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="full-name" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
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
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="email" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="px-3.5 py-2.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75 cursor-not-allowed"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="job-title" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Job Title
                    </label>
                    <input
                      id="job-title"
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="department" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Department
                    </label>
                    <input
                      id="department"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="role" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Role (Managed by Administrator)
                  </label>
                  <input
                    id="role"
                    type="text"
                    disabled
                    value={user?.role === 'MANAGER' ? 'Manager' : 'Member'}
                    className="px-3.5 py-2.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md opacity-75 cursor-not-allowed"
                  />
                </div>
                <div className="flex justify-end pt-gutter-sm">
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
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Security & Password
              </h2>
              <form onSubmit={handleChangePassword} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                  />
                </div>
                <div className="flex justify-end pt-gutter-sm">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-5 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm"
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
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Notification Preferences
              </h2>
              <form onSubmit={handleSaveNotifications} className="flex flex-col gap-gutter-md">
                <label className="flex items-center justify-between p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                  <div>
                    <p className="font-title text-title-md">In-App Task Notifications</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Receive alerts when tasks are assigned or updated.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifEnabled}
                    onChange={(e) => setNotifEnabled(e.target.checked)}
                    className="rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                  <div>
                    <p className="font-title text-title-md">Weekly Deadline Digest</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Summary of upcoming due dates and sprint milestones.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={digestEnabled}
                    onChange={(e) => setDigestEnabled(e.target.checked)}
                    className="rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                  />
                </label>

                <div className="flex justify-end pt-gutter-sm">
                  <button
                    type="submit"
                    disabled={savingNotif}
                    className="px-5 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm"
                  >
                    <span className="font-label text-label-lg">
                      {savingNotif ? 'Saving...' : 'Save Preferences'}
                    </span>
                  </button>
                </div>
              </form>
            </>
          )}
        </article>

        {/* Appearance Card (Live Light / Dark Theme Switcher) */}
        <article className="lg:col-span-4 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Appearance
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Choose your preferred WorkSync workspace theme.
          </p>

          <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
            <label className="flex items-center justify-between p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-brand-violet">
              <span className="inline-flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-warning" style={{ fontSize: 20 }}>
                  light_mode
                </span>
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Light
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
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-brand-violet">
              <span className="inline-flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-brand-violet dark:text-dark-primary" style={{ fontSize: 20 }}>
                  dark_mode
                </span>
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Dark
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
            </label>
          </div>
        </article>
      </section>
    </AppShell>
  );
}
