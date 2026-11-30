-- Allow student profiles before a full timetable exists (PWA onboarding).
alter table public.students alter column workspace_id drop not null;
alter table public.students alter column semester_id drop not null;
alter table public.students alter column section_id drop not null;