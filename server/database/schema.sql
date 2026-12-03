-- =============================================================================
-- WorkSync SaaS Project Management — Supabase PostgreSQL Schema & RLS Policies
-- =============================================================================
-- Run this entire script inside the Supabase Dashboard -> SQL Editor.
-- Safe to inspect before executing. Designed for Supabase Auth + PostgreSQL 15+.
-- =============================================================================

-- Enable UUID generation helper
create extension if not exists pgcrypto;

-- Sequential human-readable task codes (e.g., WS-101, WS-102, ...)
create sequence if not exists public.worksync_task_seq start with 101 increment by 1;

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'MEMBER' check (role in ('MANAGER', 'MEMBER')),
  job_title text not null default 'Team Member',
  department text not null default 'Product Engineering',
  avatar_url text,
  manager_id uuid references public.profiles(id) on delete set null,
  theme_preference text not null default 'light' check (theme_preference in ('light', 'dark')),
  notifications_enabled boolean not null default true,
  email_digest_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_manager_id on public.profiles(manager_id);

-- =============================================================================
-- 2. PROJECTS
-- =============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  status text not null default 'In Progress' check (status in ('Pending', 'In Progress', 'Completed', 'On Hold')),
  due_date date,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_owner_id on public.projects(owner_id);
create index if not exists idx_projects_status on public.projects(status);
create index if not exists idx_projects_due_date on public.projects(due_date);

-- =============================================================================
-- 3. PROJECT MEMBERS
-- =============================================================================
create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  project_role text not null default 'Contributor',
  assigned_at timestamptz not null default now(),
  unique (project_id, member_id)
);

create index if not exists idx_project_members_project_id on public.project_members(project_id);
create index if not exists idx_project_members_member_id on public.project_members(member_id);

-- =============================================================================
-- 4. TASKS
-- =============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  task_code text not null unique default ('WS-' || nextval('public.worksync_task_seq')::text),
  title text not null,
  description text not null default '',
  project_id uuid not null references public.projects(id) on delete cascade,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Completed')),
  due_date date,
  estimated_hours numeric(6, 2) not null default 4 check (estimated_hours >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_tasks_assignee_id on public.tasks(assignee_id);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_priority on public.tasks(priority);
create index if not exists idx_tasks_due_date on public.tasks(due_date);

-- =============================================================================
-- 5. SUBTASKS
-- =============================================================================
create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subtasks_task_id on public.subtasks(task_id);

-- =============================================================================
-- 6. NOTIFICATIONS
-- =============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'system' check (type in ('task_assigned', 'task_updated', 'project_assigned', 'deadline', 'system')),
  related_project_id uuid references public.projects(id) on delete set null,
  related_task_id uuid references public.tasks(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_is_read on public.notifications(user_id, is_read);

-- =============================================================================
-- 7. ACTIVITY LOGS
-- =============================================================================
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null check (entity_type in ('project', 'task', 'subtask', 'team', 'profile', 'auth')),
  entity_id uuid,
  entity_title text,
  project_id uuid references public.projects(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_actor_id on public.activity_logs(actor_id);
create index if not exists idx_activity_logs_project_id on public.activity_logs(project_id);
create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);

-- =============================================================================
-- TRIGGERS & HELPER FUNCTIONS
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_subtasks_updated_at on public.subtasks;
create trigger trg_subtasks_updated_at
  before update on public.subtasks
  for each row execute function public.set_updated_at();

-- Automatically set completed_at when task status transitions to/from Completed
create or replace function public.sync_task_completed_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'Completed' and (old.status is distinct from 'Completed') then
    new.completed_at = coalesce(new.completed_at, now());
  elsif new.status <> 'Completed' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tasks_completed_at on public.tasks;
create trigger trg_tasks_completed_at
  before insert or update on public.tasks
  for each row execute function public.sync_task_completed_at();

-- Automatically create a profile row whenever a user signs up / is created in auth.users
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_full_name text;
begin
  v_role := upper(coalesce(new.raw_user_meta_data ->> 'role', 'MEMBER'));
  if v_role not in ('MANAGER', 'MEMBER') then
    v_role := 'MEMBER';
  end if;

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'user@worksync.local'), '@', 1)
  );

  insert into public.profiles (id, email, full_name, role, job_title, department)
  values (
    new.id,
    lower(new.email),
    v_full_name,
    v_role,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'job_title'), ''), case when v_role = 'MANAGER' then 'Engineering Manager' else 'Team Member' end),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'department'), ''), 'Product Engineering')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- RLS security helpers (security definer avoids recursive RLS lookups)
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'MANAGER'
  );
$$;

create or replace function public.has_project_access(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects pr
    where pr.id = p_project_id
      and (
        pr.owner_id = auth.uid()
        or exists (
          select 1 from public.project_members pm
          where pm.project_id = pr.id and pm.member_id = auth.uid()
        )
      )
  );
$$;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- PROFILES policies
drop policy if exists "Authenticated users can view workspace profiles" on public.profiles;
create policy "Authenticated users can view workspace profiles"
  on public.profiles for select
  using (auth.uid() is not null);

drop policy if exists "Users can update own non-role profile fields" on public.profiles;
create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Managers can update managed member profiles" on public.profiles;
create policy "Managers can update managed member profiles"
  on public.profiles for update
  using (public.is_manager())
  with check (public.is_manager());

-- PROJECTS policies
drop policy if exists "Users can view authorized projects" on public.projects;
create policy "Users can view authorized projects"
  on public.projects for select
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.project_members pm
      where pm.project_id = id and pm.member_id = auth.uid()
    )
  );

drop policy if exists "Managers can create projects" on public.projects;
create policy "Managers can create projects"
  on public.projects for insert
  with check (public.is_manager() and owner_id = auth.uid());

drop policy if exists "Project owner managers can update projects" on public.projects;
create policy "Project owner managers can update projects"
  on public.projects for update
  using (public.is_manager() and owner_id = auth.uid())
  with check (public.is_manager() and owner_id = auth.uid());

drop policy if exists "Project owner managers can delete projects" on public.projects;
create policy "Project owner managers can delete projects"
  on public.projects for delete
  using (public.is_manager() and owner_id = auth.uid());

-- PROJECT MEMBERS policies
drop policy if exists "Users can view members of accessible projects" on public.project_members;
create policy "Users can view members of accessible projects"
  on public.project_members for select
  using (public.has_project_access(project_id));

drop policy if exists "Project owner managers can manage project members" on public.project_members;
create policy "Project owner managers can manage project members"
  on public.project_members for all
  using (
    public.is_manager()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  )
  with check (
    public.is_manager()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  );

-- TASKS policies
drop policy if exists "Users can view authorized tasks" on public.tasks;
create policy "Users can view authorized tasks"
  on public.tasks for select
  using (
    assignee_id = auth.uid()
    or (
      public.is_manager()
      and exists (
        select 1 from public.projects pr
        where pr.id = project_id and pr.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "Managers can create tasks in owned projects" on public.tasks;
create policy "Managers can create tasks in owned projects"
  on public.tasks for insert
  with check (
    public.is_manager()
    and created_by = auth.uid()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  );

drop policy if exists "Managers can update tasks in owned projects" on public.tasks;
create policy "Managers can update tasks in owned projects"
  on public.tasks for update
  using (
    public.is_manager()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  )
  with check (
    public.is_manager()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  );

drop policy if exists "Members can update own assigned tasks" on public.tasks;
create policy "Members can update own assigned tasks"
  on public.tasks for update
  using (assignee_id = auth.uid())
  with check (assignee_id = auth.uid());

drop policy if exists "Managers can delete tasks in owned projects" on public.tasks;
create policy "Managers can delete tasks in owned projects"
  on public.tasks for delete
  using (
    public.is_manager()
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id and pr.owner_id = auth.uid()
    )
  );

-- SUBTASKS policies
drop policy if exists "Users can view subtasks for accessible tasks" on public.subtasks;
create policy "Users can view subtasks for accessible tasks"
  on public.subtasks for select
  using (
    exists (
      select 1 from public.tasks t
      join public.projects pr on pr.id = t.project_id
      where t.id = task_id
        and (
          t.assignee_id = auth.uid()
          or (public.is_manager() and pr.owner_id = auth.uid())
        )
    )
  );

drop policy if exists "Managers can manage subtasks in owned projects" on public.subtasks;
create policy "Managers can manage subtasks in owned projects"
  on public.subtasks for all
  using (
    public.is_manager()
    and exists (
      select 1 from public.tasks t
      join public.projects pr on pr.id = t.project_id
      where t.id = task_id and pr.owner_id = auth.uid()
    )
  )
  with check (
    public.is_manager()
    and exists (
      select 1 from public.tasks t
      join public.projects pr on pr.id = t.project_id
      where t.id = task_id and pr.owner_id = auth.uid()
    )
  );

drop policy if exists "Members can update subtasks of own tasks" on public.subtasks;
create policy "Members can update subtasks of own tasks"
  on public.subtasks for update
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and t.assignee_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and t.assignee_id = auth.uid()
    )
  );

-- NOTIFICATIONS policies
drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ACTIVITY LOGS policies
drop policy if exists "Users can view relevant activity logs" on public.activity_logs;
create policy "Users can view relevant activity logs"
  on public.activity_logs for select
  using (
    actor_id = auth.uid()
    or (
      project_id is not null
      and public.has_project_access(project_id)
    )
  );

-- =============================================================================
-- SCHEMA GRANTS FOR SUPABASE ROLES (RLS STILL ENFORCED PER ROW)
-- =============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
