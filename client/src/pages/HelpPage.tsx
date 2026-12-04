import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useToast } from '../context/ToastContext';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

interface KnowledgeEntry {
  id: string;
  keywords: string[];
  exactQuestions?: string[];
  answer: string;
}

const WELCOME_MESSAGE =
  "Hello! I'm your WorkSync Assistant. I can help you understand your workspace, manage projects and resolve common questions.";

const UNSUPPORTED_REPLY =
  "I'm not sure about that yet. Please contact your workspace administrator or support team.";

const QUICK_QUESTIONS = [
  'How do I create and manage a project?',
  'How can I assign tasks to team members?',
  'How do I change between Light and Dark themes?',
  'What is the difference between Manager and Member permissions?',
];

const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'projects',
    exactQuestions: ['how do i create and manage a project?'],
    keywords: ['create project', 'manage project', 'new project', 'edit project', 'delete project', 'projects'],
    answer:
      'Managers can create a project by opening Projects from the navigation menu and clicking "+ Create Project". Enter the project name, description, status, due date, and assigned team members. From any Project card or Project Details page, Managers can also edit details, manage members, or delete the project. Members can view projects assigned to them.',
  },
  {
    id: 'assign-tasks',
    exactQuestions: ['how can i assign tasks to team members?'],
    keywords: ['assign task', 'assign tasks', 'assignee', 'team member', 'delegate'],
    answer:
      'As a Manager, open Tasks and click "+ Create Task" (or edit an existing task), then pick a workspace member from the Assignee dropdown. You can also manage project-level member assignments directly inside a Project Details page or review workload on the Team Members page.',
  },
  {
    id: 'themes',
    exactQuestions: ['how do i change between light and dark themes?'],
    keywords: ['light', 'dark', 'theme', 'appearance', 'mode'],
    answer:
      'You can switch between Light and Dark themes in two ways: click the theme toggle icon in the top-right header bar on workspace pages, or go to Settings → Appearance and select Light Theme or Dark Theme. Your preference is saved automatically.',
  },
  {
    id: 'permissions',
    exactQuestions: ['what is the difference between manager and member permissions?'],
    keywords: ['permission', 'permissions', 'manager', 'member', 'role', 'roles', 'difference'],
    answer:
      'Managers can create, edit, and delete projects, assign team members, create/edit/delete tasks, and view team-wide Reports & Team Performance analytics. Members can view their assigned projects and tasks, track deadlines on Calendar, and update the status or subtasks of tasks assigned to them.',
  },
  {
    id: 'tasks-crud',
    keywords: ['create task', 'edit task', 'delete task', 'subtask', 'subtasks', 'manage task'],
    answer:
      'Open the Tasks page from the navigation menu. Managers can create new tasks, filter by project, status, priority, or search query, and edit or delete tasks. Clicking any task opens Task Details, where you can review descriptions and check off subtasks.',
  },
  {
    id: 'task-status',
    keywords: ['status', 'pending', 'in progress', 'completed', 'update task'],
    answer:
      'To update a task status (Pending, In Progress, or Completed), open Tasks or click into a specific Task Details page and change the Status selector. Assigned Members can update status and subtask progress on their own tasks, and Managers can update any task in their projects.',
  },
  {
    id: 'reports',
    keywords: ['report', 'reports', 'analytics', 'chart', 'breakdown', 'deadlines', 'activity'],
    answer:
      'Open Reports from the navigation menu to view Performance Summary KPIs, Project Progress and Task Status charts, Project Performance Breakdown, Recent Project Activity, and Upcoming Deadlines. Managers also see Team Performance completion rates and can filter by timeframe (This Month, Last Quarter, Year to Date).',
  },
  {
    id: 'calendar',
    keywords: ['calendar', 'schedule', 'due date', 'deadline', 'month', 'week'],
    answer:
      'The Calendar page shows project milestones and task due dates across Monthly and Weekly views so you can monitor upcoming deadlines at a glance.',
  },
  {
    id: 'profile',
    keywords: ['profile', 'name', 'job title', 'department', 'avatar', 'bio'],
    answer:
      'Open Profile from the menu to inspect your Personal Information, Work Information, Professional Information, and Recent Activity. To update your Full Name, Job Title, or Department, click "Edit Settings" or go to Settings → Profile.',
  },
  {
    id: 'login-password',
    keywords: ['password', 'login', 'sign in', 'autofill', 'remember me', 'sidebar', 'menu', 'troubleshoot'],
    answer:
      'To change your password, go to Settings → Security, enter your current password, and save a new password (at least 6 characters). On the Login page, make sure you select the correct portal tab (Manager Login or Member Login). Use the top-left hamburger menu icon anytime to open or close the navigation sidebar.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is the difference between Manager and Member permissions?',
    a: 'Managers can create, edit, and delete projects, assign team members, create and assign tasks, and view team-wide analytics. Members view their assigned projects and tasks and update status or subtasks on tasks assigned to them.',
  },
  {
    q: 'How do I change between Light Theme and Dark Theme?',
    a: 'Click the theme icon in the page header or open Settings → Appearance to switch between Light Theme and Dark Theme.',
  },
  {
    q: 'Can I open and close the navigation sidebar anytime?',
    a: 'Yes. Click the top-left menu icon to slide open the WorkSync navigation drawer, and click outside, press Escape, or choose a page to close it automatically.',
  },
  {
    q: 'How do I update my profile or password?',
    a: 'Go to Settings from the navigation menu. Under Profile you can update your full name, job title, and department; under Security you can update your password.',
  },
];

const QUICK_GUIDES = [
  {
    title: 'Getting Started with WorkSync',
    summary: 'Explore your Dashboard summary KPIs, active projects, and upcoming deadlines.',
    icon: 'rocket_launch',
    to: '/dashboard',
  },
  {
    title: 'Creating Your First Project',
    summary: 'Set project scope, status, target due date, and assign team members.',
    icon: 'folder_open',
    to: '/projects',
  },
  {
    title: 'Managing Tasks',
    summary: 'Filter, prioritize, assign, and track task statuses and subtasks.',
    icon: 'task_alt',
    to: '/tasks',
  },
  {
    title: 'Understanding Reports',
    summary: 'Analyze completion rates, project breakdowns, team workload, and activity logs.',
    icon: 'bar_chart',
    to: '/reports',
  },
  {
    title: 'Managing Your Profile',
    summary: 'View workload stats and keep personal, work, and theme preferences updated.',
    icon: 'account_circle',
    to: '/profile',
  },
  {
    title: 'Calendar & Deadlines',
    summary: 'Track upcoming project milestones and task due dates by month or week.',
    icon: 'calendar_month',
    to: '/calendar',
  },
];

const WORKSPACE_INFO = [
  {
    title: 'Manager Permissions',
    detail: 'Create, edit, and delete projects & tasks, assign members, and inspect Team Performance.',
    icon: 'admin_panel_settings',
  },
  {
    title: 'Member Permissions',
    detail: 'Track assigned projects and tasks, toggle subtasks, update status, and monitor deadlines.',
    icon: 'group',
  },
  {
    title: 'Account Settings',
    detail: 'Manage profile details, change password under Security, and configure notification preferences.',
    icon: 'tune',
  },
  {
    title: 'Theme Customization',
    detail: 'Switch seamlessly between WorkSync Light and Dark themes with automatic profile sync.',
    icon: 'palette',
  },
];

function getTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function resolveAssistantAnswer(question: string): string {
  const normalized = question.trim().toLowerCase();
  if (!normalized) {
    return UNSUPPORTED_REPLY;
  }

  const exactMatch = KNOWLEDGE_BASE.find((entry) =>
    entry.exactQuestions?.some((eq) => normalized === eq)
  );
  if (exactMatch) {
    return exactMatch.answer;
  }

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(kw)) {
        score += kw.includes(' ') ? 3 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestEntry && bestScore > 0 ? bestEntry.answer : UNSUPPORTED_REPLY;
}

export function HelpPage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: WELCOME_MESSAGE,
      timestamp: getTimeLabel(),
    },
  ]);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const now = getTimeLabel();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      text: trimmed,
      timestamp: now,
    };
    const replyText = resolveAssistantAnswer(trimmed);
    const botMsg: ChatMessage = {
      id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'assistant',
      text: replyText,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendQuestion(chatInput);
    setChatInput('');
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        text: WELCOME_MESSAGE,
        timestamp: getTimeLabel(),
      },
    ]);
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filteredFaqs = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(normalizedQuery) ||
      item.a.toLowerCase().includes(normalizedQuery)
  );
  const filteredGuides = QUICK_GUIDES.filter(
    (guide) =>
      guide.title.toLowerCase().includes(normalizedQuery) ||
      guide.summary.toLowerCase().includes(normalizedQuery)
  );

  return (
    <AppShell
      title="Help & Support"
      subtitle="Guides, interactive workspace assistant, FAQs, and support options."
    >
      {/* Two-Column Help & Support Center */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT SECTION: WorkSync Assistant Chatbot */}
        <article className="lg:col-span-5 h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col overflow-hidden">
          {/* Assistant Header */}
          <div className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary inline-flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined" style={{ fontSize: 19 }}>
                  smart_toy
                </span>
              </span>
              <div className="min-w-0">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  WorkSync Assistant
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  Workspace FAQ &amp; quick help
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                refresh
              </span>
              Clear conversation
            </button>
          </div>

          {/* Chat Message Area */}
          <div
            ref={chatScrollRef}
            aria-live="polite"
            className="p-4 flex-1 min-h-[280px] flex flex-col gap-3 overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
          >
            {messages.map((msg) => {
              const isAssistant = msg.sender === 'assistant';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1 ${isAssistant ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 rounded-lg font-body text-body-sm ${
                      isAssistant
                        ? 'bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
                    {isAssistant ? 'WorkSync Assistant' : 'You'} • {msg.timestamp}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Predefined Quick Questions */}
          <div className="px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-2">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Suggested questions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendQuestion(question)}
                  className="text-left px-2.5 py-1.5 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet font-body text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Area */}
          <form
            onSubmit={handleChatSubmit}
            className="p-3.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2"
          >
            <label htmlFor="assistant-input" className="sr-only">
              Ask WorkSync Assistant
            </label>
            <input
              id="assistant-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about projects, tasks, themes, or roles..."
              className="flex-1 min-w-0 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50 shrink-0"
            >
              <span className="font-label text-label-md">Send</span>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                send
              </span>
            </button>
          </form>
        </article>

        {/* RIGHT SECTION: Search, FAQs, Quick Guides, Workspace Info & Contact Support */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Search Bar */}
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
              placeholder="Search help articles and guides..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          {/* Frequently Asked Questions */}
          <section className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Frequently Asked Questions
            </h2>

            {filteredFaqs.length > 0 ? (
              <div className="flex flex-col gap-2">
                {filteredFaqs.map((item, idx) => (
                  <details
                    key={item.q}
                    open={idx === 0}
                    className="p-3 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <summary className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer">
                      {item.q}
                    </summary>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No help articles matched &ldquo;{query}&rdquo;.
              </p>
            )}
          </section>

          {/* Quick Guides */}
          <section className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Quick Guides
            </h2>

            {filteredGuides.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredGuides.map((guide) => (
                  <Link
                    key={guide.title}
                    to={guide.to}
                    className="p-3 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-violet transition-colors flex items-start gap-2.5"
                  >
                    <span className="w-7 h-7 rounded-DEFAULT bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        {guide.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {guide.title}
                      </p>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {guide.summary}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No quick guides matched &ldquo;{query}&rdquo;.
              </p>
            )}
          </section>

          {/* Workspace Information + Contact Support */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Workspace Information */}
            <section className="md:col-span-7 p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Workspace Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WORKSPACE_INFO.map((info) => (
                  <div
                    key={info.title}
                    className="p-2.5 rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="material-symbols-outlined text-brand-violet dark:text-dark-primary"
                        style={{ fontSize: 16 }}
                      >
                        {info.icon}
                      </span>
                      <span className="font-title text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {info.title}
                      </span>
                    </div>
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {info.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Contact Support */}
            <aside className="md:col-span-5 p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col justify-between gap-3">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Contact Support
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Need help with workspace permissions, tasks, or account setup? Open a support ticket or manage your preferences in Settings.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      'Support request logged. You can also manage preferences in Settings.',
                      'success'
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
                >
                  <span className="font-label text-label-md">Open Support Ticket</span>
                </button>
                <Link
                  to="/settings"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-brand-violet transition-colors"
                >
                  Go to Settings
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
