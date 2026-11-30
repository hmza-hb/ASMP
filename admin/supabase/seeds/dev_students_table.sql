-- Students table for the ASMP PWA (copy of migrations/0004_students.sql).
-- Supabase SQL editor: run this file, then Settings → API → Reload schema cache.

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  identity_id uuid not null unique references public.dev_identities(id),
  full_name text not null,
  email text not null,
  campus_city text not null,
  institution_id uuid references public.institutions(id),
  department_id uuid not null references public.departments(id),
  workspace_id uuid references public.workspaces(id),
  program_id uuid references public.programs(id),
  semester_id uuid references public.semesters(id),
  section_id uuid references public.sections(id),
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index if not exists students_section_idx
  on public.students (section_id)
  where deleted_at is null;

create index if not exists students_workspace_idx
  on public.students (workspace_id)
  where deleted_at is null;

create unique index if not exists students_identity_live
  on public.students (identity_id)
  where deleted_at is null;

drop trigger if exists set_updated_at on public.students;
create trigger set_updated_at
  before update on public.students
  for each row execute procedure public.set_updated_at();

alter table public.students enable row level security;

drop policy if exists "dev_all_access" on public.students;
create policy "dev_all_access" on public.students
  for all using (true) with check (true);