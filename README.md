# WorkSync — Full-Stack SaaS Project Management Platform

WorkSync is a full-stack role-based SaaS project management application built with **React + TypeScript + Tailwind CSS**, **Node.js + Express + TypeScript**, and **Supabase (PostgreSQL + Authentication + Row Level Security)**, faithfully implementing the original Google Stitch Light & Dark UI designs.

## Project Structure

- `client/` — React + Vite + TypeScript + Tailwind CSS frontend
- `server/` — Express + TypeScript REST API backend
- `server/database/schema.sql` — Complete PostgreSQL schema, triggers, and RLS policies
- `stitch_worksync_saas_project_platform/` — Original Google Stitch UI HTML designs (preserved untouched)

## Architecture

```
React Frontend (Axios + JWT) ──▶ Express Backend (Zod + RBAC) ──▶ Supabase PostgreSQL + Auth
```

- The Supabase `SUPABASE_SERVICE_ROLE_KEY` stays exclusively on the Express backend (`server/.env`).
- Every protected API route verifies the user's Supabase JWT and enforces explicit `MANAGER` vs `MEMBER` authorization checks.

## Roles & Permissions

- **MANAGER**: Full workspace management — create/edit/delete projects, assign members, create/assign/edit/delete tasks and subtasks, invite/manage team members, view Manager Dashboard and team analytics.
- **MEMBER**: Focused personal workspace — view assigned projects and tasks, update status on their own assigned tasks, toggle subtasks on their own tasks, view personal dashboard, calendar, profile, and notifications. Members cannot access Manager routes, modify other members' tasks, or escalate their own role.

## Quick Local Setup

### 1. Supabase Database Setup
1. Create a project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** → **New query**, paste `server/database/schema.sql`, and click **Run**.
3. Open **Project Settings → API** and copy your Project URL, `anon` key, and `service_role` key.

### 2. Configure Backend (`server/.env`)
```powershell
Copy-Item server\.env.example server\.env
```
Fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` inside `server/.env`.

### 3. Run Backend & Frontend
In Terminal 1:
```powershell
cd server
npm run dev
```

In Terminal 2:
```powershell
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.


### 4.Manager login
email: dhilip22@gmail.com
pass: 22042008

### 5.Member's login
email: dharshini28@gmail.com
pass: 28102006
