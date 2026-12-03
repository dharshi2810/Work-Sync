# WorkSync Database (Supabase PostgreSQL)

This folder contains the database schema and security setup for **WorkSync**.

## Tables Created by `schema.sql`

1. **`profiles`** — Linked 1-to-1 with `auth.users`. Stores `full_name`, `email`, `role` (`MANAGER` or `MEMBER`), `job_title`, `department`, `theme_preference`, and notification settings.
2. **`projects`** — Projects owned by a Manager (`owner_id`), with `status` (`Pending`, `In Progress`, `Completed`, `On Hold`) and `due_date`.
3. **`project_members`** — Many-to-many assignment table linking users (`profiles`) to `projects`.
4. **`tasks`** — Tasks inside a project, auto-numbered with `WS-101`, `WS-102`, ..., with `priority`, `status`, `due_date`, `estimated_hours`, `assignee_id`, and `created_by`.
5. **`subtasks`** — Checklist items belonging to a parent task.
6. **`notifications`** — Per-user notifications with read/unread tracking.
7. **`activity_logs`** — Audit trail of workspace actions (`project`, `task`, `subtask`, `team`, `profile`, `auth`).

## Security & Triggers

- **Row Level Security (RLS)** is enabled on **all 7 tables**.
- **Automatic Profile Creation (`on_auth_user_created`)**: Whenever a user is created in Supabase Authentication, a matching row in `public.profiles` is automatically inserted.
- **Role Escalation Protection**: Members cannot change their own `role` via Supabase RLS or backend APIs.
- **Backend Service-Role Key**: The Express backend keeps `SUPABASE_SERVICE_ROLE_KEY` strictly on the server and enforces explicit Manager/Member ownership checks on every route.

## How to Run in Supabase

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Copy the full contents of `schema.sql` and click **Run**.
3. Open **Table Editor** and confirm all 7 tables appear with the RLS shield enabled.
