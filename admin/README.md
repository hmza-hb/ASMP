# ASMP admin

HoD workspace for NUML: teachers, courses, sections, classrooms, and a published weekly timetable.

Run from the **repo root**:

```bash
cp admin/.env.example admin/.env.local
npm install --prefix admin
npm run dev:admin
```

Open http://localhost:3000. Schema lives in [`supabase/`](supabase/).
