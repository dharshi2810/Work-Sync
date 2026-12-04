import { getSupabaseAdmin } from './config/supabase';

interface SeedUser {
  email: string;
  password: string;
  full_name: string;
  role: 'MANAGER' | 'MEMBER';
  job_title: string;
  department: string;
}

const SEED_USERS: SeedUser[] = [
  {
    email: 'dhilip22@gmail.com',
    password: '22042008',
    full_name: 'Dhilip',
    role: 'MANAGER',
    job_title: 'Engineering Manager',
    department: 'Product Engineering',
  },
  {
    email: 'dharshini28@gmail.com',
    password: '28102006',
    full_name: 'Dharshini',
    role: 'MEMBER',
    job_title: 'Full-Stack Developer',
    department: 'Product Engineering',
  },
  {
    email: 'sudha05@gmail.com',
    password: '050486',
    full_name: 'Sudha',
    role: 'MEMBER',
    job_title: 'Backend Developer',
    department: 'Platform & API',
  },
  {
    email: 'ashwin27@gmail.com',
    password: '272801',
    full_name: 'Ashwin',
    role: 'MEMBER',
    job_title: 'Frontend & QA Engineer',
    department: 'Design Systems',
  },
];

async function ensureAuthUser(
  seedUser: SeedUser,
  existingUsers: Array<{ id: string; email?: string }>,
  managerId: string | null
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = seedUser.email.toLowerCase();
  const existing = existingUsers.find((u) => u.email?.toLowerCase() === normalizedEmail);

  let userId: string;
  if (existing) {
    const { data, error } = await supabase.auth.admin.updateUserById(existing.id, {
      password: seedUser.password,
      email_confirm: true,
      user_metadata: {
        full_name: seedUser.full_name,
        role: seedUser.role,
        job_title: seedUser.job_title,
        department: seedUser.department,
      },
    });
    if (error || !data.user) {
      throw new Error(`Failed updating auth user ${normalizedEmail}: ${error?.message}`);
    }
    userId = data.user.id;
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password: seedUser.password,
      email_confirm: true,
      user_metadata: {
        full_name: seedUser.full_name,
        role: seedUser.role,
        job_title: seedUser.job_title,
        department: seedUser.department,
      },
    });
    if (error || !data.user) {
      throw new Error(`Failed creating auth user ${normalizedEmail}: ${error?.message}`);
    }
    userId = data.user.id;
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      email: normalizedEmail,
      full_name: seedUser.full_name,
      role: seedUser.role,
      job_title: seedUser.job_title,
      department: seedUser.department,
      manager_id: seedUser.role === 'MANAGER' ? null : managerId,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    throw new Error(`Failed upserting profile ${normalizedEmail}: ${profileError.message}`);
  }

  return userId;
}

async function seedDatabase() {
  const supabase = getSupabaseAdmin();
  console.log('Seeding WorkSync users and sample projects/tasks across all 4 logins...');

  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) {
    throw new Error(`Failed to list existing users: ${listError.message}`);
  }

  const existingUsers = listData?.users ?? [];
  const managerId = await ensureAuthUser(SEED_USERS[0], existingUsers, null);
  const member1Id = await ensureAuthUser(SEED_USERS[1], existingUsers, managerId);
  const member2Id = await ensureAuthUser(SEED_USERS[2], existingUsers, managerId);
  const member3Id = await ensureAuthUser(SEED_USERS[3], existingUsers, managerId);

  const memberIdsByEmail: Record<string, string> = {
    'dhilip22@gmail.com': managerId,
    'dharshini28@gmail.com': member1Id,
    'sudha05@gmail.com': member2Id,
    'ashwin27@gmail.com': member3Id,
  };

  // Seed 4 realistic projects owned by Dhilip
  const seedProjects = [
    {
      name: 'Hospital Management System',
      description: 'A complete hospital operations, ward scheduling, and patient intake platform.',
      status: 'In Progress',
      due_date: '2026-12-20',
      members: [member1Id, member2Id, member3Id],
    },
    {
      name: 'E-Commerce Platform',
      description: 'Online shopping platform with secure checkout, cart, and order tracking.',
      status: 'In Progress',
      due_date: '2026-12-28',
      members: [member1Id, member2Id],
    },
    {
      name: 'Student Portal',
      description: 'Academic portal for student attendance, grading, and faculty announcements.',
      status: 'Completed',
      due_date: '2026-12-10',
      members: [member1Id, member3Id],
    },
    {
      name: 'Analytics Dashboard',
      description: 'Executive reporting, sprint velocity metrics, and KPI visualization workspace.',
      status: 'In Progress',
      due_date: '2027-01-05',
      members: [member2Id, member3Id],
    },
    {
      name: 'WorkSync Mobile App',
      description: 'Cross-platform companion app for push alerts, quick status updates, and offline task viewing.',
      status: 'In Progress',
      due_date: '2027-01-12',
      members: [member1Id, member2Id, member3Id],
    },
    {
      name: 'Cloud Security & Audit',
      description: 'Automated vulnerability scanning, RBAC policy verification, and SOC2 compliance checks.',
      status: 'Pending',
      due_date: '2027-01-19',
      members: [member1Id, member2Id, member3Id],
    },
  ];

  const { data: existingProjects } = await supabase
    .from('projects')
    .select('id, name')
    .eq('owner_id', managerId);

  const projectIdByName: Record<string, string> = {};
  for (const p of existingProjects ?? []) {
    projectIdByName[p.name] = p.id;
  }

  for (const proj of seedProjects) {
    let projectId = projectIdByName[proj.name];
    if (!projectId) {
      const { data: inserted, error } = await supabase
        .from('projects')
        .insert({
          name: proj.name,
          description: proj.description,
          status: proj.status,
          due_date: proj.due_date,
          owner_id: managerId,
        })
        .select('id')
        .single();
      if (error || !inserted) {
        throw new Error(`Failed inserting project ${proj.name}: ${error?.message}`);
      }
      projectId = inserted.id;
      projectIdByName[proj.name] = projectId;
    }

    const memberRows = Array.from(new Set([managerId, ...proj.members])).map((uid) => ({
      project_id: projectId,
      member_id: uid,
      project_role: uid === managerId ? 'Project Owner' : 'Contributor',
    }));
    await supabase.from('project_members').upsert(memberRows, {
      onConflict: 'project_id,member_id',
    });
  }

  // Seed 10 realistic tasks across the 4 projects
  const seedTasks = [
    {
      title: 'Implement user authentication & JWT refresh',
      description: 'Build Manager & Member login flow with Supabase Auth, JWT verification, and role guards.',
      projectName: 'E-Commerce Platform',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'High',
      status: 'In Progress',
      due_date: '2026-12-05',
      estimated_hours: 8,
      subtasks: [
        'Configure Manager & Member segmented login switch',
        'Wire Supabase Auth token validation middleware',
        'Test invalid credentials and expired sessions',
      ],
    },
    {
      title: 'Design PostgreSQL database schema',
      description: 'Create relational tables for patients, wards, appointments, and staff roles with RLS.',
      projectName: 'Hospital Management System',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'High',
      status: 'Completed',
      due_date: '2026-12-01',
      estimated_hours: 6,
      subtasks: ['Create tables and foreign keys', 'Enable RLS policies'],
    },
    {
      title: 'Build patient intake API endpoints',
      description: 'Implement validated Express REST APIs for patient registration and ward assignment.',
      projectName: 'Hospital Management System',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'High',
      status: 'In Progress',
      due_date: '2026-12-11',
      estimated_hours: 10,
      subtasks: ['Add Zod request schemas', 'Connect Express controller to PostgreSQL'],
    },
    {
      title: 'Fix mobile UI responsiveness across tables',
      description: 'Ensure all dashboard tables and navigation drawers adapt cleanly on tablet and mobile.',
      projectName: 'Student Portal',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Medium',
      status: 'Completed',
      due_date: '2026-12-02',
      estimated_hours: 5,
      subtasks: ['Test mobile drawer toggle', 'Verify horizontal table scrolling'],
    },
    {
      title: 'Integrate payment gateway webhook handler',
      description: 'Verify payment signatures and update order fulfillment status automatically.',
      projectName: 'E-Commerce Platform',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'High',
      status: 'Pending',
      due_date: '2026-12-02', // intentionally overdue for dashboard testing
      estimated_hours: 7,
      subtasks: ['Verify webhook HMAC signature', 'Add idempotent order update'],
    },
    {
      title: 'Create interactive analytics charts',
      description: 'Render completion donut and project progress bar charts using Recharts.',
      projectName: 'Analytics Dashboard',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'Medium',
      status: 'Completed',
      due_date: '2026-12-03',
      estimated_hours: 6,
      subtasks: ['Configure responsive chart container', 'Match Light and Dark theme tokens'],
    },
    {
      title: 'Role-based ward permissions audit',
      description: 'Verify Members cannot modify another member tasks or escalate privileges.',
      projectName: 'Hospital Management System',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'High',
      status: 'Completed',
      due_date: '2026-12-03',
      estimated_hours: 4,
      subtasks: ['Test 403 on manager-only routes', 'Verify RLS profile update guard'],
    },
    {
      title: 'Build product catalog search and filters',
      description: 'Support real-time search by title and filtering by category, price, and status.',
      projectName: 'E-Commerce Platform',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Medium',
      status: 'Pending',
      due_date: '2026-12-14',
      estimated_hours: 6,
      subtasks: [],
    },
    {
      title: 'Optimize API query indexes and caching',
      description: 'Add composite indexes for task filtering by assignee, status, and due date.',
      projectName: 'Analytics Dashboard',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'Low',
      status: 'In Progress',
      due_date: '2026-12-18',
      estimated_hours: 5,
      subtasks: [],
    },
    {
      title: 'Finalize faculty grade export CSV report',
      description: 'Generate downloadable semester summary report for academic coordinators.',
      projectName: 'Student Portal',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'Low',
      status: 'Completed',
      due_date: '2026-12-09',
      estimated_hours: 4,
      subtasks: [],
    },
    // Additional rich sample tasks across all 4 logins
    {
      title: 'Implement push notification service worker',
      description: 'Register background service worker for instant task assignment and deadline alerts.',
      projectName: 'WorkSync Mobile App',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'High',
      status: 'In Progress',
      due_date: '2026-12-07',
      estimated_hours: 8,
      subtasks: [
        'Configure notification permission prompt',
        'Handle foreground toast fallback',
      ],
    },
    {
      title: 'Build sprint velocity export modal',
      description: 'Allow managers to preview and download sprint metrics summary per project.',
      projectName: 'Analytics Dashboard',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'Medium',
      status: 'Pending',
      due_date: '2026-12-16',
      estimated_hours: 5,
      subtasks: ['Add timeframe breakdown preview', 'Format date columns cleanly'],
    },
    {
      title: 'Audit JWT token expiry & refresh edge cases',
      description: 'Verify automatic session renewal and clean logout redirect across concurrent tabs.',
      projectName: 'Cloud Security & Audit',
      assigneeEmail: 'dharshini28@gmail.com',
      priority: 'High',
      status: 'Pending',
      due_date: '2026-12-22',
      estimated_hours: 6,
      subtasks: ['Simulate 401 token expiry', 'Confirm saved accounts stay intact on logout'],
    },
    {
      title: 'Develop offline task cache synchronization',
      description: 'Persist recent assigned tasks locally and sync status updates on reconnect.',
      projectName: 'WorkSync Mobile App',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'High',
      status: 'Completed',
      due_date: '2026-12-06',
      estimated_hours: 9,
      subtasks: ['Implement local queue storage', 'Resolve conflict timestamps'],
    },
    {
      title: 'Set up automated rate limiting middleware',
      description: 'Protect auth and task mutation endpoints against brute-force or burst traffic.',
      projectName: 'Cloud Security & Audit',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'High',
      status: 'Pending',
      due_date: '2026-12-08',
      estimated_hours: 5,
      subtasks: ['Add per-IP auth throttling', 'Return structured 429 API error'],
    },
    {
      title: 'Build pharmacy inventory REST endpoints',
      description: 'Create endpoints to track medication stock levels and reorder thresholds.',
      projectName: 'Hospital Management System',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'Medium',
      status: 'In Progress',
      due_date: '2026-12-15',
      estimated_hours: 7,
      subtasks: ['Add Zod payload validation', 'Add low-stock alert trigger'],
    },
    {
      title: 'Add order invoice PDF summary endpoint',
      description: 'Generate structured order summary payloads for completed e-commerce checkouts.',
      projectName: 'E-Commerce Platform',
      assigneeEmail: 'sudha05@gmail.com',
      priority: 'Low',
      status: 'Completed',
      due_date: '2026-12-12',
      estimated_hours: 4,
      subtasks: [],
    },
    {
      title: 'Design interactive mobile task swipe cards',
      description: 'Create responsive task status cards with quick actions for touch screens.',
      projectName: 'WorkSync Mobile App',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Medium',
      status: 'In Progress',
      due_date: '2026-12-07',
      estimated_hours: 6,
      subtasks: ['Verify accessible tap targets', 'Add Light & Dark mode states'],
    },
    {
      title: 'Implement checkout promo code validation UI',
      description: 'Display real-time coupon eligibility, discount preview, and error feedback.',
      projectName: 'E-Commerce Platform',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Medium',
      status: 'In Progress',
      due_date: '2026-12-10',
      estimated_hours: 5,
      subtasks: ['Wire validation feedback banner', 'Add discount summary row'],
    },
    {
      title: 'Run WCAG contrast & keyboard accessibility check',
      description: 'Audit focus rings, tab order, and ARIA labels across core workspace views.',
      projectName: 'Cloud Security & Audit',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Low',
      status: 'Pending',
      due_date: '2026-12-24',
      estimated_hours: 4,
      subtasks: ['Verify Escape key closes modals and drawer', 'Check dark mode contrast'],
    },
    {
      title: 'Build dark theme heatmap widgets for reports',
      description: 'Add compact weekly completion trend indicators matching the lavender/purple palette.',
      projectName: 'Analytics Dashboard',
      assigneeEmail: 'ashwin27@gmail.com',
      priority: 'Low',
      status: 'Completed',
      due_date: '2026-12-05',
      estimated_hours: 5,
      subtasks: ['Verify chart tooltip colors', 'Test responsive grid resize'],
    },
    {
      title: 'Review Q4 sprint capacity & release readiness',
      description: 'Conduct cross-project milestone check across Engineering, Platform, and Design teams.',
      projectName: 'Analytics Dashboard',
      assigneeEmail: 'dhilip22@gmail.com',
      priority: 'High',
      status: 'In Progress',
      due_date: '2026-12-09',
      estimated_hours: 4,
      subtasks: ['Review overdue tasks with owners', 'Approve December release schedule'],
    },
    {
      title: 'Approve cloud security compliance checklist',
      description: 'Sign off on database RLS coverage, environment hardening, and secret rotation policy.',
      projectName: 'Cloud Security & Audit',
      assigneeEmail: 'dhilip22@gmail.com',
      priority: 'Medium',
      status: 'Pending',
      due_date: '2026-12-26',
      estimated_hours: 3,
      subtasks: ['Verify RLS policy test suite', 'Confirm backup schedule'],
    },
  ];

  const { data: existingTasks } = await supabase
    .from('tasks')
    .select('id, title')
    .eq('created_by', managerId);

  const existingTaskTitles = new Set((existingTasks ?? []).map((t) => t.title));
  let insertedTasksCount = 0;

  for (const item of seedTasks) {
    if (existingTaskTitles.has(item.title)) continue;
    const projectId = projectIdByName[item.projectName];
    const assigneeId = memberIdsByEmail[item.assigneeEmail];

    const { data: createdTask, error } = await supabase
      .from('tasks')
      .insert({
        title: item.title,
        description: item.description,
        project_id: projectId,
        assignee_id: assigneeId,
        created_by: managerId,
        priority: item.priority,
        status: item.status,
        due_date: item.due_date,
        estimated_hours: item.estimated_hours,
      })
      .select('id')
      .single();

    if (error || !createdTask) {
      throw new Error(`Failed inserting task "${item.title}": ${error?.message}`);
    }
    insertedTasksCount++;

    if (item.subtasks.length > 0) {
      await supabase.from('subtasks').insert(
        item.subtasks.map((stTitle, idx) => ({
          task_id: createdTask.id,
          title: stTitle,
          is_completed: item.status === 'Completed' || idx === 0,
          position: idx,
        }))
      );
    }

    await supabase.from('notifications').insert({
      user_id: assigneeId,
      title: 'Task Assigned',
      message: `You were assigned "${item.title}" in ${item.projectName}.`,
      type: 'task_assigned',
      related_project_id: projectId,
      related_task_id: createdTask.id,
    });

    await supabase.from('activity_logs').insert({
      actor_id: managerId,
      action: `Assigned "${item.title}"`,
      entity_type: 'task',
      entity_id: createdTask.id,
      entity_title: item.title,
      project_id: projectId,
    });
  }

  console.log(
    `Seed complete! 4 accounts ready, ${Object.keys(projectIdByName).length} projects, ${insertedTasksCount} new tasks inserted (${seedTasks.length} total seeded tasks).`
  );
}

seedDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
