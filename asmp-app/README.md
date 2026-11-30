# ASMP app

Student and teacher PWA for NUML. Same Supabase project as [`../admin`](../admin).

```bash
cp asmp-app/.env.example asmp-app/.env.local
```

Use the same `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as the admin app. Set `NEXT_PUBLIC_APP_URL` to this app’s public origin (dev: `http://localhost:3001`).

On an existing Supabase project, run migrations from [`../admin/supabase/migrations/`](../admin/supabase/migrations/) in the SQL editor (including `0004_students.sql`). If PostgREST still complains, run `NOTIFY pgrst, 'reload schema';`.

From the **repo root**:

```bash
npm install --prefix asmp-app
npm run dev:app
```

Open http://localhost:3001. Add to Home Screen on iOS for the PWA shell.
