-- ============================================================
-- Personal Daily Agent — Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Notes (daily journal entries)
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  content text not null,
  date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Todos
create table if not exists todos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  completed boolean not null default false,
  tags text[] not null default '{}',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  created_at timestamptz not null default now()
);

-- Projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Reminders
create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  reminder_time timestamptz not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Chat history
create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger notes_updated_at before update on notes
  for each row execute function update_updated_at();

create trigger projects_updated_at before update on projects
  for each row execute function update_updated_at();

-- ============================================================
-- Seed Data — Pre-load your projects
-- ============================================================
insert into projects (name, description, status, progress) values
  ('Qlub', 'Restaurant payments & digital menu platform', 'active', 65),
  ('RevelQ', 'Queue management and customer flow system', 'active', 40),
  ('Karak Finder', 'App to discover the best karak chai spots', 'active', 20)
on conflict do nothing;
