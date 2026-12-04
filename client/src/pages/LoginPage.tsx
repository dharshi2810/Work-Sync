import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginBackdropCanvas, LoginWorkspace3D } from '../components/LoginWorkspace3D';
import { getInitials } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  getApiErrorMessage,
  getSavedAccounts,
  isRememberMeEnabled,
  removeSavedAccount,
  SavedAccount,
} from '../services/api';
import { UserRole } from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<UserRole>('MANAGER');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => isRememberMeEnabled());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() => getSavedAccounts());
  const [accountsMenuOpen, setAccountsMenuOpen] = useState(false);
  const [selectedAccountEmail, setSelectedAccountEmail] = useState<string>('');

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const accountsContainerRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(false);

  const roleSavedAccounts = savedAccounts.filter((acc) => acc.role === roleTab);

  // Close Saved Accounts menu on outside click or Escape key
  useEffect(() => {
    if (!accountsMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountsContainerRef.current &&
        !accountsContainerRef.current.contains(e.target as Node)
      ) {
        setAccountsMenuOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [accountsMenuOpen]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleRoleSwitch = (nextRole: UserRole) => {
    if (nextRole === roleTab) return;
    setRoleTab(nextRole);
    setShowPassword(false);
    setEmailError(null);
    setPasswordError(null);
    setServerError(null);
    setAccountsMenuOpen(false);
    setSelectedAccountEmail('');
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentRole: UserRole) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextRole: UserRole = currentRole === 'MANAGER' ? 'MEMBER' : 'MANAGER';
      handleRoleSwitch(nextRole);
      const nextBtnId = nextRole === 'MANAGER' ? 'tab-manager' : 'tab-member';
      document.getElementById(nextBtnId)?.focus();
    }
  };

  const handleSelectSavedAccount = (account: SavedAccount) => {
    if (emailInputRef.current) {
      emailInputRef.current.value = account.email;
      emailInputRef.current.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setSelectedAccountEmail(account.email);
    setEmailError(null);
    setServerError(null);
    setAccountsMenuOpen(false);

    // Move focus to password field so user or browser autofill can complete sign-in cleanly
    passwordInputRef.current?.focus();
  };

  const handleUseDifferentEmail = () => {
    if (emailInputRef.current) {
      emailInputRef.current.value = '';
      emailInputRef.current.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (passwordInputRef.current) {
      passwordInputRef.current.value = '';
    }
    setSelectedAccountEmail('');
    setEmailError(null);
    setServerError(null);
    setAccountsMenuOpen(false);
    emailInputRef.current?.focus();
  };

  const handleRemoveSavedAccount = (
    e: React.MouseEvent<HTMLButtonElement>,
    account: SavedAccount
  ) => {
    e.stopPropagation();
    const updated = removeSavedAccount(account.email, account.role);
    setSavedAccounts(updated);

    if (selectedAccountEmail.toLowerCase() === account.email.toLowerCase()) {
      setSelectedAccountEmail('');
      if (emailInputRef.current && emailInputRef.current.value.trim().toLowerCase() === account.email.toLowerCase()) {
        emailInputRef.current.value = '';
      }
    }

    showToast(`Removed ${account.email} from saved accounts.`, 'info');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    // Read directly from native DOM refs so Chrome Password Manager autofill is always captured
    const rawEmail = (emailInputRef.current?.value ?? '').trim();
    const rawPassword = passwordInputRef.current?.value ?? '';

    let hasError = false;
    if (!EMAIL_PATTERN.test(rawEmail)) {
      setEmailError('Please enter a valid work email address');
      hasError = true;
    } else {
      setEmailError(null);
    }

    if (rawPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      hasError = true;
    } else {
      setPasswordError(null);
    }

    if (hasError) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setServerError(null);

    try {
      const user = await login(rawEmail, rawPassword, roleTab, rememberMe);
      setSavedAccounts(getSavedAccounts());
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to sign in. Check your credentials.');
      setServerError(msg);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const emailInputId = roleTab === 'MANAGER' ? 'manager-work-email' : 'member-work-email';
  const passwordInputId = roleTab === 'MANAGER' ? 'manager-password-input' : 'member-password-input';

  const activeTabClass =
    'h-10 px-gutter-sm sm:px-gutter-md rounded-DEFAULT bg-gradient-to-r from-deep-violet via-electric-purple to-magenta text-light-on-primary font-label text-label-lg shadow-sm transition-transform duration-tab-switch ease-tab-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple whitespace-nowrap flex items-center justify-center';
  const inactiveTabClass =
    'h-10 px-gutter-sm sm:px-gutter-md rounded-DEFAULT text-light-on-primary-container dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high font-label text-label-lg transition-colors duration-tab-switch ease-tab-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple whitespace-nowrap flex items-center justify-center';

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased selection:bg-electric-purple/20 selection:text-deep-violet dark:selection:text-dark-primary transition-colors duration-tab-switch relative">
      {/* Top-Right Theme Toggle */}
      <div className="fixed top-gutter-md right-gutter-md lg:top-gutter-lg lg:right-gutter-lg z-40">
        <button
          id="theme-toggle-btn"
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Toggle Light Theme' : 'Toggle Dark Theme'}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-surface/90 dark:bg-dark-surface-container/90 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface shadow-md shadow-deep-violet/10 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple"
        >
          <span
            className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
          <span className="font-label text-label-lg">
            {isDark ? 'Light Theme' : 'Dark Theme'}
          </span>
        </button>
      </div>

      {/* Main Unified Auth Shell (Single Continuous Lavender/Purple Backdrop) */}
      <main
        ref={backdropRef}
        id="unified-backdrop"
        className="relative min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 overflow-x-clip bg-gradient-to-br from-light-surface-container-low via-lavender to-light-surface-container-low dark:from-dark-surface dark:via-dark-surface-container-low dark:to-dark-surface transition-colors duration-tab-switch"
      >
        {/* Unified Particle & Geometric Ambient Canvas */}
        <LoginBackdropCanvas containerRef={backdropRef} />
        <div
          className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-electric-purple/15 dark:bg-electric-purple/25 blur-3xl pointer-events-none z-0"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-lavender/60 dark:bg-deep-violet/20 blur-3xl pointer-events-none z-0"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 right-0 w-[460px] h-[460px] rounded-full bg-magenta/10 dark:bg-magenta/20 blur-3xl pointer-events-none z-0"
          aria-hidden="true"
        />

        {/* LEFT SECTION: 3D Animated Workspace */}
        <LoginWorkspace3D />

        {/* RIGHT SECTION: Translucent Rounded Login Form Card */}
        <section
          aria-label="WorkSync Authentication"
          className="relative z-10 flex items-center justify-center p-gutter-md sm:p-gutter-xl lg:p-10"
        >
          <div className="w-full max-w-[432px] flex flex-col gap-gutter-md sm:gap-gutter-lg bg-light-surface/85 dark:bg-dark-surface-container/85 backdrop-blur-xl p-gutter-lg sm:p-gutter-xl rounded-xl border border-light-on-primary/70 dark:border-dark-outline-variant/60 shadow-xl shadow-deep-violet/10 dark:shadow-black/40">
            {/* Card Header: 64x64 Logo + 34x34 W Symbol + Heading */}
            <div className="flex flex-col items-center text-center gap-gutter-xs">
              <div className="w-16 h-16 rounded-xl bg-lavender dark:bg-dark-primary-container flex items-center justify-center mb-gutter-sm shadow-md shadow-deep-violet/10">
                <svg
                  className="w-[34px] h-[34px] text-deep-violet dark:text-dark-primary"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 9L10.5 23L16 12L21.5 23L27 9"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Welcome to WorkSync
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sign in to your workspace
              </p>
            </div>

            {/* Role Selection Tabs */}
            <div className="w-full">
              <div
                role="tablist"
                aria-label="Login Role"
                className="grid grid-cols-2 p-gutter-xs rounded-md bg-lavender dark:bg-dark-surface-container gap-gutter-xs"
              >
                <button
                  id="tab-manager"
                  role="tab"
                  type="button"
                  aria-selected={roleTab === 'MANAGER'}
                  aria-controls="worksync-manager-login-form"
                  tabIndex={roleTab === 'MANAGER' ? 0 : -1}
                  onClick={() => handleRoleSwitch('MANAGER')}
                  onKeyDown={(e) => handleTabKeyDown(e, 'MANAGER')}
                  className={roleTab === 'MANAGER' ? activeTabClass : inactiveTabClass}
                >
                  <span className="font-label text-label-lg">Manager Login</span>
                </button>
                <button
                  id="tab-member"
                  role="tab"
                  type="button"
                  aria-selected={roleTab === 'MEMBER'}
                  aria-controls="worksync-member-login-form"
                  tabIndex={roleTab === 'MEMBER' ? 0 : -1}
                  onClick={() => handleRoleSwitch('MEMBER')}
                  onKeyDown={(e) => handleTabKeyDown(e, 'MEMBER')}
                  className={roleTab === 'MEMBER' ? activeTabClass : inactiveTabClass}
                >
                  <span className="font-label text-label-lg">Member Login</span>
                </button>
              </div>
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

            {/* Login Form — distinct role-keyed native form supporting Chrome Password Manager autofill */}
            <form
              key={roleTab}
              id={roleTab === 'MANAGER' ? 'worksync-manager-login-form' : 'worksync-member-login-form'}
              name={roleTab === 'MANAGER' ? 'worksync-manager-login' : 'worksync-member-login'}
              method="post"
              action="/login"
              autoComplete="on"
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-gutter-md"
            >
              {/* Work Email + Role-Scoped Saved Accounts Selector */}
              <div ref={accountsContainerRef} className="relative flex flex-col gap-gutter-xs w-full">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={emailInputId}
                    className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    Work Email
                  </label>

                  {roleSavedAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAccountsMenuOpen((prev) => !prev)}
                      aria-expanded={accountsMenuOpen}
                      aria-controls="saved-accounts-dropdown"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-lavender dark:bg-dark-primary-container text-deep-violet dark:text-dark-on-primary-container font-label text-label-sm hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">
                        history
                      </span>
                      <span>
                        Saved ({roleSavedAccounts.length})
                      </span>
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">
                        {accountsMenuOpen ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-gutter-md pointer-events-none"
                  >
                    mail
                  </span>
                  <input
                    ref={emailInputRef}
                    id={emailInputId}
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    inputMode="email"
                    placeholder="name@company.com"
                    onChange={(e) => {
                      setSelectedAccountEmail(e.target.value);
                      if (emailError) setEmailError(null);
                      if (serverError) setServerError(null);
                    }}
                    className={`w-full pl-11 ${
                      roleSavedAccounts.length > 0 ? 'pr-10' : 'pr-gutter-md'
                    } h-11 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline font-body text-body-md focus:border-electric-purple focus:ring-2 focus:ring-electric-purple/25 focus:outline-none transition-colors duration-state-change`}
                  />
                  {roleSavedAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAccountsMenuOpen((prev) => !prev)}
                      aria-label={`Choose saved ${roleTab === 'MANAGER' ? 'Manager' : 'Member'} account`}
                      className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high hover:text-deep-violet dark:hover:text-dark-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">
                        {accountsMenuOpen ? 'arrow_drop_up' : 'arrow_drop_down'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Saved Accounts Dropdown */}
                {accountsMenuOpen && roleSavedAccounts.length > 0 && (
                  <div
                    id="saved-accounts-dropdown"
                    role="region"
                    aria-label={`Remembered ${roleTab === 'MANAGER' ? 'Manager' : 'Member'} accounts`}
                    className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl shadow-deep-violet/15 dark:shadow-black/40 overflow-hidden"
                  >
                    <div className="px-3 py-2 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-high/50 flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Remembered {roleTab === 'MANAGER' ? 'Manager' : 'Member'} Accounts
                      </span>
                      <span className="font-body text-[11px] text-light-outline dark:text-dark-outline">
                        Select to fill
                      </span>
                    </div>

                    <ul className="max-h-52 overflow-y-auto divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                      {roleSavedAccounts.map((acc, index) => {
                        const isSelected =
                          selectedAccountEmail.trim().toLowerCase() === acc.email.toLowerCase();
                        return (
                          <li
                            key={`${acc.role}-${acc.email}`}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectSavedAccount(acc)}
                              className="flex-1 min-w-0 flex items-center gap-2.5 text-left focus:outline-none"
                            >
                              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-deep-violet to-magenta text-light-on-primary font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                {getInitials(acc.fullName || acc.email)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-title text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                                    {acc.email}
                                  </span>
                                  {index === 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-lavender dark:bg-dark-primary-container text-deep-violet dark:text-dark-on-primary-container font-label text-[10px] shrink-0">
                                      Recent
                                    </span>
                                  )}
                                </div>
                                {acc.fullName && (
                                  <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                    {acc.fullName}
                                  </p>
                                )}
                              </div>
                              {isSelected && (
                                <span
                                  className="material-symbols-outlined text-deep-violet dark:text-dark-primary shrink-0"
                                  style={{ fontSize: 16 }}
                                  aria-hidden="true"
                                >
                                  check
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleRemoveSavedAccount(e, acc)}
                              aria-label={`Remove ${acc.email} from saved accounts`}
                              title="Remove saved account"
                              className="p-1 rounded-md text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 transition-colors shrink-0"
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                                close
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="px-3 py-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/40">
                      <button
                        type="button"
                        onClick={handleUseDifferentEmail}
                        className="w-full flex items-center justify-center gap-1.5 font-label text-label-sm text-deep-violet dark:text-dark-primary hover:underline py-0.5"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                          person_add
                        </span>
                        Use a different email address
                      </button>
                    </div>
                  </div>
                )}

                {emailError && (
                  <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                    {emailError}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="flex flex-col gap-gutter-xs w-full">
                <label
                  htmlFor={passwordInputId}
                  className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-gutter-md pointer-events-none"
                  >
                    lock
                  </span>
                  <input
                    ref={passwordInputRef}
                    id={passwordInputId}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    onChange={() => {
                      if (passwordError) setPasswordError(null);
                      if (serverError) setServerError(null);
                    }}
                    className="w-full h-11 pl-11 pr-11 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline font-body text-body-md focus:border-electric-purple focus:ring-2 focus:ring-electric-purple/25 focus:outline-none transition-colors duration-state-change"
                  />
                  <button
                    id="toggle-password-btn"
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                {passwordError && (
                  <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                    {passwordError}
                  </p>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between gap-gutter-sm">
                <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded-sm border-light-outline-variant dark:border-dark-outline-variant text-deep-violet focus:ring-electric-purple bg-light-surface dark:bg-dark-surface-container"
                  />
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Remember Me
                  </span>
                </label>
                <a
                  id="forgot-password-link"
                  href="#forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    showToast(
                      'Contact your workspace Manager or check Supabase Auth to reset your password.',
                      'info'
                    );
                  }}
                  className="font-label text-label-lg text-deep-violet dark:text-dark-primary hover:text-magenta dark:hover:text-dark-tertiary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple rounded-sm"
                >
                  Forgot Password?
                </a>
              </div>

              {/* Primary Sign-In Button */}
              <button
                id="signin-submit-btn"
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-gradient-to-r from-deep-violet via-electric-purple to-magenta text-light-on-primary font-label text-label-lg shadow-lg shadow-deep-violet/25 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-purple focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <span className="font-label text-label-lg">
                  {isSubmitting
                    ? 'Signing in...'
                    : roleTab === 'MANAGER'
                      ? 'Sign in as Manager'
                      : 'Sign in as Member'}
                </span>
                {!isSubmitting && (
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                )}
              </button>
            </form>

            {/* Card Footer */}
            <footer className="pt-gutter-md border-t border-light-outline-variant/60 dark:border-dark-outline-variant/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Authenticated via Supabase Auth
                </span>
              </div>
              <span className="font-label text-label-sm text-deep-violet dark:text-dark-primary">
                {roleTab === 'MANAGER' ? 'Manager Portal' : 'Member Portal'}
              </span>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
