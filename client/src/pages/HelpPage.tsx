import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useToast } from '../context/ToastContext';

const FAQ_ITEMS = [
  {
    q: 'What is the difference between Manager and Member permissions?',
    a: 'Managers can create, edit, and delete projects, assign team members, create and assign tasks, and view team-wide analytics. Members view their assigned projects and tasks and update status or subtasks only on tasks assigned to them.',
  },
  {
    q: 'How do I change between Light Theme and Dark Theme?',
    a: 'Click the theme icon in any page header or open Settings → Appearance to choose Light or Dark mode.',
  },
  {
    q: 'Can I collapse the sidebar for more workspace?',
    a: 'Yes. Click the collapse icon next to the WorkSync logo in the sidebar to switch between expanded and icon-only rail modes.',
  },
  {
    q: 'How do I update my profile or password?',
    a: 'Go to Settings from the sidebar. Under Profile you can update your name, job title, and department; under Security you can update your password.',
  },
];

export function HelpPage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');

  const filteredFaqs = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AppShell
      title="Help & Support"
      subtitle="Guides, frequently asked questions, and workspace support."
    >
      {/* Search Bar */}
      <section className="max-w-xl">
        <div className="relative">
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline"
            style={{ fontSize: 18 }}
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles..."
            className="w-full pl-10 pr-4 py-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
          />
        </div>
      </section>

      {/* Guides & FAQ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Frequently Asked Questions
          </h2>

          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
              >
                <summary className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface cursor-pointer">
                  {item.q}
                </summary>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                  {item.a}
                </p>
              </details>
            ))
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No help articles matched &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>

        <aside className="lg:col-span-5 p-gutter-lg rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Contact Support
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Need help with workspace permissions or account setup? Our support team responds within 2 business hours.
          </p>
          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                showToast('Support request logged. You can also manage preferences in Settings.', 'success')
              }
              className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
            >
              <span className="font-label text-label-lg">Open Support Ticket</span>
            </button>
            <Link
              to="/settings"
              className="inline-flex items-center justify-center px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet"
            >
              Go to Settings
            </Link>
          </div>
        </aside>
      </section>
    </AppShell>
  );
}
