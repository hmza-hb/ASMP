# NUML ASMP

One repo, two Next.js apps, one Supabase project.

| App | Folder | Port | Who |
| --- | --- | --- | --- |
| Admin | [`admin/`](admin/) | 3000 | HoDs and department staff |
| Student / teacher PWA | [`asmp-app/`](asmp-app/) | 3001 | Students and teachers |

Schema, migrations, and seeds live in [`admin/supabase/`](admin/supabase/). Both apps talk to the same Postgres.

## Local setup

```bash
cp admin/.env.example admin/.env.local
cp asmp-app/.env.example asmp-app/.env.local
```

Put the same `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in both. Then:

```bash
npm install --prefix admin
npm install --prefix asmp-app

npm run dev:admin   # http://localhost:3000
npm run dev:app     # http://localhost:3001
```

## Production

Deploy each folder as its own Vercel (or similar) project:

- Admin: **Root Directory** `admin`, env `NEXT_PUBLIC_SUPABASE_*` and `NEXT_PUBLIC_APP_URL` (public admin origin).
- PWA: **Root Directory** `asmp-app`, same Supabase keys, `NEXT_PUBLIC_APP_URL` (public PWA origin, also in Supabase Auth redirect URLs).

```bash
npm run build
```

builds both apps.

## Schema

Run SQL in the Supabase editor in order under `admin/supabase/migrations/`, then optional seeds such as `admin/supabase/seeds/dev_lahore_cs_spring_2026.sql`.
