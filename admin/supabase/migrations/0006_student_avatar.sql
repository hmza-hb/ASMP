-- Optional photo on student profiles (ASMP PWA /me page).
alter table public.students
  add column if not exists avatar_url text;
