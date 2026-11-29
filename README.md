# NUML ASMP

Academic Scheduling & Management Platform for NUML department administrators.

This repository currently contains the **admin application only**. Student and teacher apps will consume the same Supabase database later. Authentication is intentionally deferred; a documented local development identity is used instead.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui
- Motion for React, TanStack Table, React Hook Form, Zod
- Supabase PostgreSQL

## Setup

1. Create a Supabase project.
2. Open the SQL editor and run the full script in [`supabase/asmp.sql`](supabase/asmp.sql) on a **fresh** project. Schema only — no seed rows.
3. Copy environment variables:

```bash
cp .env.example .env.local
```

Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

4. Install and run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

After the schema is applied, open **onboarding** (`/onboarding`): choose your NUML campus, department, and academic year, verify as head of department (email code flow is wired for production; development accepts any code), then add classrooms, teachers, courses, and timetables from the workspace.

Department and campus lists are hardcoded for NUML in `lib/data/` and synced to Supabase when you complete onboarding.

## Head-of-department sign-in

Production email OTP is prepared in `lib/auth/hod-verification.ts` (`HOD_VERIFICATION_ENABLED`). While it is `false`, the onboarding screen shows a development banner and any verification code is accepted.

Verified sessions are stored in `dev_identities` (replace with Supabase Auth later).

## Teacher invites

Adding a teacher issues a **personal invite link** (`/join/<token>`, 90-day validity until used or regenerated). Teachers must confirm the registered official email and a verification code (`lib/auth/teacher-verification.ts`, dev mode accepts any code). Admins copy or **regenerate** links from the teacher profile page. Run `supabase/migrations/0003_teacher_invites.sql` on existing databases (or use the latest `supabase/asmp.sql` on a fresh project). Set `NEXT_PUBLIC_APP_URL` so invite links use your public host.

## Security model

Row Level Security is enabled on every table. The included policies allow the anon key to read and write **for local development only**. They are not a production security boundary. Do not ship the current policies to a public environment.

Never expose a service-role key to the browser.

## Product surface

- Onboarding and department workspaces
- Teachers, courses, semesters, sections, classrooms
- Weekly timetable grid with conflict-checked manual scheduling
- Constraint-based timetable generation (replaceable later with OR-Tools)
- Draft / published / archived timetable versions
- Events and request review

Classrooms are university-wide. Scheduling conflicts are checked across workspaces for rooms.

## Keyboard

`Ctrl/Cmd + K` opens the command menu.
