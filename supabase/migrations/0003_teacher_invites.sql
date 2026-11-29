-- Teacher app invites + optional profile claim timestamp.
-- Run after 0001 on existing projects, or use updated supabase/asmp.sql for fresh installs.

alter table public.teachers
  add column if not exists claimed_at timestamptz;

create table if not exists public.teacher_invites (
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

create index if not exists teacher_invites_teacher_idx
  on public.teacher_invites (teacher_id, created_at desc);

create unique index if not exists teacher_invites_token_hash_active
  on public.teacher_invites (token_hash)
  where revoked_at is null and used_at is null;

create index if not exists teacher_invites_workspace_idx
  on public.teacher_invites (workspace_id)
  where revoked_at is null and used_at is null;

alter table public.teacher_invites enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'teacher_invites' and policyname = 'dev_all_access'
  ) then
    create policy "dev_all_access" on public.teacher_invites for all using (true) with check (true);
  end if;
end;
$$;

insert into storage.buckets (id, name, public)
values ('teacher-avatars', 'teacher-avatars', true)
on conflict (id) do update set public = true;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'dev_teacher_avatars'
  ) then
    create policy "dev_teacher_avatars" on storage.objects
      for all using (bucket_id = 'teacher-avatars')
      with check (bucket_id = 'teacher-avatars');
  end if;
end;
$$;