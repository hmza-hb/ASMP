-- NUML Academic Scheduling & Management Platform
-- Production schema only — no seed data. Run once on a fresh Supabase project
-- (SQL editor: paste supabase/asmp.sql, which mirrors this file).
-- Institutions, departments, classrooms, faculty, and timetables are created
-- through the admin application.
--
-- SECURITY NOTE
-- Authentication is not implemented yet. Row Level Security is enabled on every
-- table, with explicit DEVELOPMENT policies that allow the anon key to read and
-- write. These policies are not production-ready. Replace them with
-- authenticated, workspace-scoped policies before any public deployment.
-- Service-role keys must never be sent to the browser.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Core university structure
-- ---------------------------------------------------------------------------

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null,
  city text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index institutions_code_live
  on public.institutions (code)
  where deleted_at is null;

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  name text not null,
  code text not null,
  slug text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index departments_institution_slug_live
  on public.departments (institution_id, slug)
  where deleted_at is null;

create unique index departments_institution_code_live
  on public.departments (institution_id, code)
  where deleted_at is null;

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  label text not null,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  check (ends_on >= starts_on)
);

create unique index academic_years_institution_label_live
  on public.academic_years (institution_id, label)
  where deleted_at is null;

create table public.academic_terms (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id),
  name text not null,
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  check (ends_on >= starts_on)
);

create unique index academic_terms_year_name_live
  on public.academic_terms (academic_year_id, name)
  where deleted_at is null;

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id),
  name text not null,
  code text not null,
  degree_level text not null default 'undergraduate',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index programs_department_code_live
  on public.programs (department_id, code)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Local development identity (replace with Supabase Auth later)
-- ---------------------------------------------------------------------------

create table public.dev_identities (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  department_id uuid not null references public.departments(id),
  academic_year_id uuid not null references public.academic_years(id),
  name text not null,
  slug text not null,
  created_by uuid references public.dev_identities(id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index workspaces_slug_live
  on public.workspaces (slug)
  where deleted_at is null;

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  identity_id uuid not null references public.dev_identities(id),
  display_name text not null,
  email text not null,
  role text not null default 'admin',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workspace_id, identity_id)
);

create table public.workspace_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  semester_count integer not null default 8 check (semester_count between 1 and 16),
  working_days text[] not null default array['monday','tuesday','wednesday','thursday','friday'],
  opening_time time not null default '08:00',
  closing_time time not null default '17:00',
  lecture_duration_minutes integer not null default 75 check (lecture_duration_minutes > 0),
  break_duration_minutes integer not null default 15 check (break_duration_minutes >= 0),
  lunch_break_enabled boolean not null default false,
  lunch_break_start time,
  lunch_break_end time,
  slot_preference text not null default 'balanced'
    check (slot_preference in ('morning','balanced','afternoon')),
  avoid_teacher_back_to_back boolean not null default true,
  reduce_student_idle boolean not null default true,
  distribute_lectures boolean not null default true,
  balance_teacher_workload boolean not null default true,
  max_daily_lectures_per_section integer not null default 4,
  treat_back_to_back_as_hard boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- Academic entities
-- ---------------------------------------------------------------------------

create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  program_id uuid not null references public.programs(id),
  academic_year_id uuid not null references public.academic_years(id),
  academic_term_id uuid references public.academic_terms(id),
  number integer not null check (number > 0),
  name text not null,
  semester_type text not null default 'regular'
    check (semester_type in ('regular','summer')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index semesters_workspace_program_number_live
  on public.semesters (workspace_id, program_id, number)
  where deleted_at is null;

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  semester_id uuid not null references public.semesters(id),
  program_id uuid not null references public.programs(id),
  name text not null,
  capacity integer not null check (capacity > 0),
  student_count integer check (student_count is null or student_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index sections_workspace_name_live
  on public.sections (workspace_id, name)
  where deleted_at is null;

create table public.students (
  id uuid primary key default gen_random_uuid(),
  identity_id uuid not null unique references public.dev_identities(id),
  full_name text not null,
  email text not null,
  campus_city text not null,
  institution_id uuid references public.institutions(id),
  department_id uuid not null references public.departments(id),
  workspace_id uuid not null references public.workspaces(id),
  program_id uuid references public.programs(id),
  semester_id uuid not null references public.semesters(id),
  section_id uuid not null references public.sections(id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index students_section_idx
  on public.students (section_id)
  where deleted_at is null;

create index students_workspace_idx
  on public.students (workspace_id)
  where deleted_at is null;

create unique index students_identity_live
  on public.students (identity_id)
  where deleted_at is null;

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  full_name text not null,
  official_email text not null,
  designation text not null,
  qualification text not null,
  avatar_url text,
  phone text,
  employment_status text not null default 'active'
    check (employment_status in ('active','on_leave','inactive')),
  claimed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index teachers_workspace_email_live
  on public.teachers (workspace_id, official_email)
  where deleted_at is null;

create table public.teacher_invites (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.dev_identities(id),
  created_at timestamptz not null default timezone('utc', now())
);

create index teacher_invites_teacher_idx
  on public.teacher_invites (teacher_id, created_at desc);

create unique index teacher_invites_token_hash_active
  on public.teacher_invites (token_hash)
  where revoked_at is null and used_at is null;

create index teacher_invites_workspace_idx
  on public.teacher_invites (workspace_id)
  where revoked_at is null and used_at is null;

create table public.teacher_availability (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_time > start_time)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  code text not null,
  title text not null,
  credit_hours numeric(3,1) not null check (credit_hours > 0),
  course_type text not null
    check (course_type in ('theory','lab','practical','seminar')),
  description text,
  default_duration_minutes integer not null default 75,
  weekly_sessions integer not null default 2 check (weekly_sessions > 0),
  required_room_type text
    check (
      required_room_type is null
      or required_room_type in (
        'standard_classroom','computer_lab','science_lab','auditorium','seminar_room'
      )
    ),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index courses_workspace_code_live
  on public.courses (workspace_id, code)
  where deleted_at is null;

create table public.course_semester_links (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (course_id, semester_id)
);

create table public.course_offerings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  course_id uuid not null references public.courses(id),
  semester_id uuid not null references public.semesters(id),
  section_id uuid not null references public.sections(id),
  teacher_id uuid references public.teachers(id),
  weekly_sessions integer not null default 2 check (weekly_sessions > 0),
  duration_minutes integer not null default 75,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index course_offerings_section_course_live
  on public.course_offerings (section_id, course_id)
  where deleted_at is null;

-- Classrooms are university-wide shared resources, not department-owned.
create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  name text not null,
  building text not null,
  floor text not null,
  capacity integer not null check (capacity > 0),
  room_type text not null
    check (room_type in (
      'standard_classroom','computer_lab','science_lab','auditorium','seminar_room'
    )),
  equipment text[] not null default '{}',
  availability_status text not null default 'available'
    check (availability_status in ('available','maintenance','unavailable')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index classrooms_institution_name_live
  on public.classrooms (institution_id, name)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Timetables
-- ---------------------------------------------------------------------------

create table public.timetable_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  academic_term_id uuid references public.academic_terms(id),
  label text not null,
  status text not null default 'draft'
    check (status in ('draft','published','archived')),
  notes text,
  generation_meta jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  published_by uuid references public.dev_identities(id),
  supersedes_id uuid references public.timetable_versions(id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create unique index timetable_versions_one_draft_per_workspace
  on public.timetable_versions (workspace_id)
  where status = 'draft' and deleted_at is null;

create unique index timetable_versions_one_published_per_workspace
  on public.timetable_versions (workspace_id)
  where status = 'published' and deleted_at is null;

create table public.scheduled_classes (
  id uuid primary key default gen_random_uuid(),
  timetable_version_id uuid not null references public.timetable_versions(id) on delete cascade,
  course_offering_id uuid not null references public.course_offerings(id),
  course_id uuid not null references public.courses(id),
  teacher_id uuid not null references public.teachers(id),
  section_id uuid not null references public.sections(id),
  classroom_id uuid not null references public.classrooms(id),
  day_of_week integer not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null,
  source text not null default 'manual' check (source in ('manual','generated')),
  warning_codes text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  check (end_time > start_time)
);

create table public.timetable_constraints (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  kind text not null check (kind in ('hard','soft')),
  code text not null,
  enabled boolean not null default true,
  weight integer not null default 1,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workspace_id, code)
);

-- ---------------------------------------------------------------------------
-- Events, requests, notifications, audit
-- ---------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  event_type text not null
    check (event_type in (
      'seminar','workshop','examination','department_event','university_event','holiday','other'
    )),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text,
  classroom_id uuid references public.classrooms(id),
  reserves_classroom boolean not null default false,
  organizer text,
  visibility text not null default 'department'
    check (visibility in ('department','university')),
  registration_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  check (ends_at > starts_at),
  check (reserves_classroom = false or classroom_id is not null)
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  request_type text not null
    check (request_type in (
      'makeup_class','class_cancellation','room_change','schedule_change','availability_request'
    )),
  status text not null default 'pending'
    check (status in ('pending','approved','rejected')),
  title text not null,
  description text,
  requester_name text not null,
  requester_role text not null default 'admin'
    check (requester_role in ('admin','teacher','student')),
  scheduled_class_id uuid references public.scheduled_classes(id),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create table public.request_decisions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  decision text not null check (decision in ('approved','rejected')),
  decided_by uuid references public.dev_identities(id),
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  identity_id uuid references public.dev_identities(id),
  title text not null,
  body text not null,
  kind text not null default 'info',
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete set null,
  actor_id uuid references public.dev_identities(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index departments_institution_idx on public.departments (institution_id) where deleted_at is null;
create index academic_years_institution_idx on public.academic_years (institution_id, starts_on desc) where deleted_at is null;
create index academic_terms_year_idx on public.academic_terms (academic_year_id, starts_on) where deleted_at is null;
create index programs_department_idx on public.programs (department_id) where deleted_at is null;
create index workspaces_institution_idx on public.workspaces (institution_id) where deleted_at is null;
create index workspaces_department_idx on public.workspaces (department_id) where deleted_at is null;
create index workspace_members_identity_idx on public.workspace_members (identity_id);
create index course_semester_links_semester_idx on public.course_semester_links (semester_id);
create index course_semester_links_course_idx on public.course_semester_links (course_id);
create index course_offerings_semester_idx on public.course_offerings (semester_id) where deleted_at is null;
create index course_offerings_section_idx on public.course_offerings (section_id) where deleted_at is null;
create index course_offerings_course_idx on public.course_offerings (course_id) where deleted_at is null;
create index scheduled_classes_grid_idx on public.scheduled_classes (timetable_version_id, day_of_week, start_time) where deleted_at is null;
create index notifications_identity_unread_idx on public.notifications (identity_id, created_at desc) where read_at is null;
create index semesters_workspace_idx on public.semesters (workspace_id) where deleted_at is null;
create index sections_workspace_idx on public.sections (workspace_id) where deleted_at is null;
create index sections_semester_idx on public.sections (semester_id) where deleted_at is null;
create index teachers_workspace_idx on public.teachers (workspace_id) where deleted_at is null;
create index teacher_availability_teacher_idx on public.teacher_availability (teacher_id, day_of_week);
create index courses_workspace_idx on public.courses (workspace_id) where deleted_at is null;
create index course_offerings_workspace_idx on public.course_offerings (workspace_id) where deleted_at is null;
create index course_offerings_teacher_idx on public.course_offerings (teacher_id) where deleted_at is null;
create index classrooms_institution_idx on public.classrooms (institution_id) where deleted_at is null;
create index timetable_versions_workspace_idx on public.timetable_versions (workspace_id, status) where deleted_at is null;
create index scheduled_classes_version_idx on public.scheduled_classes (timetable_version_id) where deleted_at is null;
create index scheduled_classes_classroom_idx on public.scheduled_classes (classroom_id, day_of_week) where deleted_at is null;
create index scheduled_classes_teacher_idx on public.scheduled_classes (teacher_id, day_of_week) where deleted_at is null;
create index scheduled_classes_section_idx on public.scheduled_classes (section_id, day_of_week) where deleted_at is null;
create index events_workspace_idx on public.events (workspace_id, starts_at) where deleted_at is null;
create index events_classroom_idx on public.events (classroom_id, starts_at) where deleted_at is null and reserves_classroom;
create index requests_workspace_idx on public.requests (workspace_id, status) where deleted_at is null;
create index audit_logs_workspace_idx on public.audit_logs (workspace_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'institutions','departments','academic_years','academic_terms','programs',
    'dev_identities','workspaces','workspace_members','workspace_settings',
    'semesters','sections','students','teachers','teacher_invites','teacher_availability','courses',
    'course_offerings','classrooms','timetable_versions','scheduled_classes',
    'timetable_constraints','events','requests'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute procedure public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Conflict enforcement
-- Classroom uniqueness is global across published and proposed (draft) classes,
-- except a workspace may overlap its own currently published version while a
-- replacement draft is being prepared.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_scheduled_class_constraints()
returns trigger
language plpgsql
as $$
declare
  version_workspace uuid;
  version_status text;
  other_teacher text;
  other_section text;
  other_room text;
  room_capacity integer;
  room_type text;
  room_status text;
  section_capacity integer;
  course_required_room text;
  opening time;
  closing time;
  working text[];
  day_name text;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  select workspace_id, status
    into version_workspace, version_status
  from public.timetable_versions
  where id = new.timetable_version_id;

  select capacity into section_capacity
  from public.sections
  where id = new.section_id;

  select c.capacity, c.room_type, c.availability_status, c.name
    into room_capacity, room_type, room_status, other_room
  from public.classrooms c
  where c.id = new.classroom_id;

  if room_status is distinct from 'available' then
    raise exception 'Room % is not available for scheduling.', other_room;
  end if;

  if room_capacity < section_capacity then
    raise exception 'Room % capacity (%) is insufficient for this section (%).',
      other_room, room_capacity, section_capacity;
  end if;

  select required_room_type into course_required_room
  from public.courses
  where id = new.course_id;

  if course_required_room is not null and course_required_room is distinct from room_type then
    raise exception 'Room type does not match the course requirement.';
  end if;

  select ws.opening_time, ws.closing_time, ws.working_days
    into opening, closing, working
  from public.workspace_settings ws
  where ws.workspace_id = version_workspace;

  day_name := (array['monday','tuesday','wednesday','thursday','friday','saturday','sunday'])[new.day_of_week];

  if working is not null and not (day_name = any (working)) then
    raise exception 'Classes cannot be scheduled on %.', initcap(day_name);
  end if;

  if opening is not null and (new.start_time < opening or new.end_time > closing) then
    raise exception 'Class must fall within university working hours.';
  end if;

  select t.full_name into other_teacher
  from public.scheduled_classes sc
  join public.teachers t on t.id = sc.teacher_id
  where sc.deleted_at is null
    and sc.timetable_version_id = new.timetable_version_id
    and sc.teacher_id = new.teacher_id
    and sc.day_of_week = new.day_of_week
    and sc.start_time < new.end_time
    and sc.end_time > new.start_time
    and sc.id is distinct from new.id
  limit 1;

  if other_teacher is not null then
    raise exception '% is already assigned to another class during this period.', other_teacher;
  end if;

  select s.name into other_section
  from public.scheduled_classes sc
  join public.sections s on s.id = sc.section_id
  where sc.deleted_at is null
    and sc.timetable_version_id = new.timetable_version_id
    and sc.section_id = new.section_id
    and sc.day_of_week = new.day_of_week
    and sc.start_time < new.end_time
    and sc.end_time > new.start_time
    and sc.id is distinct from new.id
  limit 1;

  if other_section is not null then
    raise exception 'Section % already has a class during this period.', other_section;
  end if;

  select c.name into other_room
  from public.scheduled_classes sc
  join public.classrooms c on c.id = sc.classroom_id
  join public.timetable_versions tv on tv.id = sc.timetable_version_id
  where sc.deleted_at is null
    and tv.deleted_at is null
    and tv.status in ('draft','published')
    and sc.classroom_id = new.classroom_id
    and sc.day_of_week = new.day_of_week
    and sc.start_time < new.end_time
    and sc.end_time > new.start_time
    and sc.id is distinct from new.id
    and (
      tv.workspace_id is distinct from version_workspace
      or tv.id = new.timetable_version_id
    )
  limit 1;

  if other_room is not null then
    raise exception 'Room % is occupied by another class during this time.', other_room;
  end if;

  if exists (
    select 1
    from public.events e
    where e.deleted_at is null
      and e.reserves_classroom
      and e.classroom_id = new.classroom_id
      and (
        extract(isodow from timezone('Asia/Karachi', e.starts_at))::integer = new.day_of_week
      )
      and (e.starts_at::time) < new.end_time
      and (e.ends_at::time) > new.start_time
  ) then
    raise exception 'Room is reserved by an event during this time.';
  end if;

  return new;
end;
$$;

create trigger scheduled_classes_enforce_constraints
before insert or update on public.scheduled_classes
for each row execute procedure public.enforce_scheduled_class_constraints();

create or replace function public.publish_timetable_version(
  p_version_id uuid,
  p_publisher_id uuid
)
returns uuid
language plpgsql
as $$
declare
  v_workspace uuid;
  v_status text;
  v_previous uuid;
begin
  select workspace_id, status
    into v_workspace, v_status
  from public.timetable_versions
  where id = p_version_id
    and deleted_at is null
  for update;

  if v_workspace is null then
    raise exception 'Timetable version not found.';
  end if;

  if v_status is distinct from 'draft' then
    raise exception 'Only draft timetables can be published.';
  end if;

  select id into v_previous
  from public.timetable_versions
  where workspace_id = v_workspace
    and status = 'published'
    and deleted_at is null
  for update;

  if v_previous is not null then
    update public.timetable_versions
    set status = 'archived'
    where id = v_previous;
  end if;

  update public.timetable_versions
  set
    status = 'published',
    published_at = timezone('utc', now()),
    published_by = p_publisher_id,
    supersedes_id = v_previous
  where id = p_version_id;

  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    v_workspace,
    p_publisher_id,
    'publish_timetable',
    'timetable_version',
    p_version_id,
    jsonb_build_object('supersedes_id', v_previous)
  );

  return p_version_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- DEVELOPMENT RLS
-- Replace these policies with authenticated, workspace-scoped rules before
-- production. Do not treat this as a security boundary.
-- ---------------------------------------------------------------------------

alter table public.institutions enable row level security;
alter table public.departments enable row level security;
alter table public.academic_years enable row level security;
alter table public.academic_terms enable row level security;
alter table public.programs enable row level security;
alter table public.dev_identities enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_settings enable row level security;
alter table public.semesters enable row level security;
alter table public.sections enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.teacher_invites enable row level security;
alter table public.teacher_availability enable row level security;
alter table public.courses enable row level security;
alter table public.course_semester_links enable row level security;
alter table public.course_offerings enable row level security;
alter table public.classrooms enable row level security;
alter table public.timetable_versions enable row level security;
alter table public.scheduled_classes enable row level security;
alter table public.timetable_constraints enable row level security;
alter table public.events enable row level security;
alter table public.requests enable row level security;
alter table public.request_decisions enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'institutions','departments','academic_years','academic_terms','programs',
    'dev_identities','workspaces','workspace_members','workspace_settings',
    'semesters','sections','students','teachers','teacher_invites','teacher_availability','courses',
    'course_semester_links','course_offerings','classrooms','timetable_versions',
    'scheduled_classes','timetable_constraints','events','requests',
    'request_decisions','notifications','audit_logs'
  ]
  loop
    execute format(
      'create policy "dev_all_access" on public.%I for all using (true) with check (true)',
      t
    );
  end loop;
end;
$$;

insert into storage.buckets (id, name, public)
values ('teacher-avatars', 'teacher-avatars', true)
on conflict (id) do update set public = true;

create policy "dev_teacher_avatars" on storage.objects
  for all using (bucket_id = 'teacher-avatars')
  with check (bucket_id = 'teacher-avatars');
