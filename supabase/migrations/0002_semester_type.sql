-- Replace semester lifecycle status with regular / summer type.
-- Run on databases created before this change.

alter table public.semesters
  drop constraint if exists semesters_status_check;

alter table public.semesters
  add column if not exists semester_type text;

update public.semesters
set semester_type = 'regular'
where semester_type is null;

alter table public.semesters
  alter column semester_type set default 'regular',
  alter column semester_type set not null;

alter table public.semesters
  drop column if exists status;

alter table public.semesters
  drop constraint if exists semesters_semester_type_check;

alter table public.semesters
  add constraint semesters_semester_type_check
  check (semester_type in ('regular', 'summer'));