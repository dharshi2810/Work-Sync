import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { LoginIllustration } from '../components/LoginIllustration';
import { WorkSyncLogo } from '../components/WorkSyncLogo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { UserRole } from '../types';

const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid work email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<UserRole>('MANAGER');
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRoleTab(nextRole);
    setServerError(null);
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password, roleTab);
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to sign in. Check your credentials.');
      setServerError(msg);
    }
  };

  const activeTabClass =
    'py-2.5 px-4 rounded-DEFAULT bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm transition-all duration-state-change';
  const inactiveTabClass =
    'py-2.5 px-4 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change';

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-state-change flex flex-col items-center justify-center p-gutter-md md:p-gutter-xl relative">
      {/* Top-right theme switcher */}
      <div className="absolute top-6 right-6 flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Light or Dark theme"
          className="inline-flex items-center gap-gutter-sm px-3.5 py-2 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface shadow-sm hover:border-brand-violet transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-brand-violet dark:text-dark-primary" style={{ fontSize: 18 }}>
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
          <span className="font-label text-label-md">
            {isDark ? 'Light Theme' : 'Dark Theme'}
          </span>
        </button>
      </div>

      {/* Main Auth Container */}
      <main className="w-full max-w-5xl mt-10 sm:mt-0 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand & Illustration Panel */}
        <section className="lg:col-span-6 p-gutter-lg md:p-gutter-xl bg-gradient-to-br from-[#F3ECFF] via-[#F7F2FF] to-[#FCEBF6] dark:from-dark-surface-container dark:to-dark-surface flex flex-col justify-between gap-gutter-md border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-gutter-md">
            <WorkSyncLogo size={40} withContainer />
            <div>
              <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                WorkSync
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Project Management
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Manage Projects. Track Tasks. Grow Together.
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Keep sprints, deadlines, and team capacity aligned in one unified workspace.
            </p>
          </div>

          <div className="w-full pt-gutter-sm">
            <LoginIllustration />
          </div>
        </section>

        {/* Right Sign-In Form Panel */}
        <section className="lg:col-span-6 p-gutter-xl flex flex-col justify-center gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-gutter-sm">
            <WorkSyncLogo size={44} />
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Welcome to WorkSync
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to your workspace
            </p>
          </div>

          {/* Manager / Member Segmented Switch */}
          <div
            role="tablist"
            aria-label="Login role"
            className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'MANAGER'}
              onClick={() => handleRoleSwitch('MANAGER')}
              className={roleTab === 'MANAGER' ? activeTabClass : inactiveTabClass}
            >
              <span className="font-label text-label-lg">Manager Login</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'MEMBER'}
              onClick={() => handleRoleSwitch('MEMBER')}
              className={roleTab === 'MEMBER' ? activeTabClass : inactiveTabClass}
            >
              <span className="font-label text-label-lg">Member Login</span>
            </button>
          </div>

          {serverError && (
            <div
              role="alert"
              className="p-3 rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm flex items-start gap-gutter-sm"
            >
              <span className="material-symbols-outlined shrink-0 mt-0.5" style={{ fontSize: 18 }}>
                error
              </span>
              <span>{serverError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="email-input"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Work Email
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3.5 text-light-outline dark:text-dark-outline"
                  style={{ fontSize: 18 }}
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  id="email-input"
                  type="email"
                  autoComplete="email"
                  placeholder={roleTab === 'MANAGER' ? 'dhilip22@gmail.com' : 'dharshini28@gmail.com'}
                  {...register('email')}
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
                />
              </div>
              {errors.email && (
                <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="password-input"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3.5 text-light-outline dark:text-dark-outline"
                  style={{ fontSize: 18 }}
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                  className="w-full pl-10 pr-11 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {errors.password && (
                <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="rounded border-light-outline dark:border-dark-outline text-brand-violet focus:ring-brand-violet"
                />
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Remember me
                </span>
              </label>
              <Link
                to="/help"
                onClick={(e) => {
                  e.preventDefault();
                  setValue('email', '');
                  showToast('Contact your workspace Manager or check Supabase Auth to reset your password.', 'info');
                }}
                className="font-label text-label-md text-brand-violet dark:text-dark-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet transition-opacity duration-state-change disabled:opacity-60"
            >
              <span className="font-label text-label-lg">
                {isSubmitting
                  ? 'Signing in...'
                  : roleTab === 'MANAGER'
                    ? 'Sign in as Manager'
                    : 'Sign in as Member'}
              </span>
            </button>
          </form>

          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-body text-body-sm">Authenticated via Supabase Auth</span>
            <span className="font-label text-label-sm text-brand-violet dark:text-dark-primary">
              {roleTab === 'MANAGER' ? 'Manager Portal' : 'Member Portal'}
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
