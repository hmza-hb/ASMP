#!/usr/bin/env python3
"""
Parse NUML BS CS (Morning) timetable PDF → dev SQL seed for Supabase.

Usage:
  pip install pdfplumber
  python scripts/build_lahore_cs_seed.py \\
    --pdf /path/to/Fall_2026_CS_Timetable_V6.pdf \\
    --out supabase/seeds/dev_lahore_cs_spring_2026.sql
"""

from __future__ import annotations

import argparse
import re
import textwrap
from pathlib import Path

import pdfplumber

SLOT_TIMES: dict[int, tuple[str, str]] = {
    1: ("08:00", "09:20"),
    2: ("09:30", "10:50"),
    3: ("11:00", "12:20"),
    4: ("12:30", "13:50"),
    5: ("14:00", "15:20"),
    6: ("15:30", "16:50"),
}

DURATION_RE = re.compile(
    r"\((\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\)|\((\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2}\s*[AP]M)\)",
    re.I,
)


def parse_cell(cell: str | None) -> dict | None:
    if not cell or not str(cell).strip():
        return None
    text = str(cell).strip()
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if not lines:
        return None
    title = re.sub(r"\s*\(\d.*", "", lines[0]).strip()
    if not title or title.startswith("S-"):
        return None
    start, end = None, None
    m = DURATION_RE.search(lines[0])
    if m:
        start = m.group(1) or m.group(3)
        end = m.group(2) or m.group(4)
    room = None
    teacher = None
    for line in lines[1:]:
        if teacher is None and line.startswith(("Mr.", "Ms.", "Dr.")):
            teacher = line
        elif room is None and (
            re.search(r"CR-|Lab|Floor|Ground|Mezzanine", line, re.I)
            or line.startswith(("CS ", "SE ", "DLD "))
        ):
            room = line.split(" - ")[0].strip()
    if start and end:
        end = end.replace(" ", "").upper().replace("PM", "").replace("AM", "")
        if len(end) == 4 and ":" not in end:
            pass
        elif re.match(r"\d{1,2}:\d{2}", end):
            h, mi = end.split(":")
            eh = int(h)
            if eh < 8:
                eh += 12
            end = f"{eh:02d}:{mi}"
        start = start if len(start) == 5 else start
    return {
        "title": title,
        "room": room,
        "teacher": teacher,
        "start_time": start,
        "end_time": end,
    }


def semester_from_label(label: str | None) -> int | None:
    if not label:
        return None
    m = re.search(r"(\d+)", label)
    return int(m.group(1)) if m else None


def parse_page_table(page: pdfplumber.page.Page, day: int) -> list[dict]:
    tables = page.extract_tables()
    if not tables:
        return []
    t = tables[0]
    entries: list[dict] = []
    current_sem: int | None = None
    r = 3
    while r < len(t):
        row = t[r]
        sem_label = row[0]
        if sem_label and "Semester" in str(sem_label):
            current_sem = semester_from_label(str(sem_label))
        sec = (row[1] or "").strip()
        if sec not in ("M1", "M2", "A", "B") or current_sem is None:
            r += 1
            continue

        def add(col: int, slot: int, sem: int, section: str) -> None:
            if col >= len(row):
                return
            parsed = parse_cell(row[col])
            if not parsed:
                return
            st, en = parsed.get("start_time"), parsed.get("end_time")
            if not st or not en:
                st, en = SLOT_TIMES[slot]
            entries.append(
                {
                    **parsed,
                    "day": day,
                    "slot": slot,
                    "semester": sem,
                    "section": section,
                    "start_time": st,
                    "end_time": en,
                }
            )

        if current_sem <= 4:
            for slot, col in enumerate(range(2, 8), start=1):
                add(col, slot, current_sem, sec)
            r += 1
            continue

        if current_sem == 5 and sec == "A" and r + 3 < len(t):
            # PDF packs 5th–6th sections in a 4-row block; lower rows reuse wrong semester labels.
            rows_block = [t[r], t[r + 1], t[r + 2], t[r + 3]]

            def put_block(row_idx: int, col: int, slot: int, sem: int, section: str) -> None:
                row = rows_block[row_idx]
                if col >= len(row):
                    return
                parsed = parse_cell(row[col])
                if not parsed:
                    return
                st, en = parsed.get("start_time"), parsed.get("end_time")
                if not st or not en:
                    st, en = SLOT_TIMES[slot]
                entries.append(
                    {
                        **parsed,
                        "day": day,
                        "slot": slot,
                        "semester": sem,
                        "section": section,
                        "start_time": st,
                        "end_time": en,
                    }
                )

            def row_cell_empty(row_idx: int, col: int) -> bool:
                row = rows_block[row_idx]
                if col >= len(row):
                    return True
                return not row[col] or not parse_cell(row[col])

            def scan_row(row_idx: int, sem: int, section: str) -> None:
                row = rows_block[row_idx]
                for col in range(2, min(8, len(row))):
                    if row[col]:
                        put_block(row_idx, col, col - 1, sem, section)

            scan_row(0, 5, "A")
            scan_row(1, 5, "B")
            for col in (2, 3):
                if row_cell_empty(0, col):
                    put_block(2, col, col - 1, 5, "A")
            for col in range(4, 8):
                put_block(2, col, col - 1, 6, "A")
            for col in (2, 3):
                if row_cell_empty(1, col):
                    put_block(3, col, col - 1, 5, "B")
            for col in range(4, 8):
                if row_cell_empty(1, col):
                    put_block(3, col, col - 1, 6, "B")
            r += 4
            current_sem = 6
            continue

        if current_sem >= 7 and sec in ("", "A"):
            for slot, col in enumerate(range(2, 8), start=1):
                add(col, slot, current_sem, "A" if current_sem == 7 else "B")
            if r + 1 < len(t) and not t[r + 1][0]:
                cont = t[r + 1]
                for slot, col in enumerate(range(2, 8), start=1):
                    parsed = parse_cell(cont[col])
                    if parsed:
                        st, en = SLOT_TIMES[slot]
                        section = "B" if current_sem == 8 else "A"
                        entries.append(
                            {
                                **parsed,
                                "day": day,
                                "slot": slot,
                                "semester": current_sem,
                                "section": section,
                                "start_time": st,
                                "end_time": en,
                            }
                        )
                r += 1
            r += 1
            continue

        r += 1
    return entries


def normalize_time(t: str | None) -> str:
    if not t or t == "None":
        return ""
    t = t.strip()
    if ":" not in t:
        return t
    h, m = t.split(":", 1)
    return f"{int(h):02d}:{m[:2]}"


def consolidate_entries(entries: list[dict]) -> list[dict]:
    """One row per class occurrence; PDF often repeats multi-slot blocks (e.g. AICT 9:30–11:40)."""
    merged: dict[tuple, dict] = {}
    for e in entries:
        slot = e["slot"]
        st = normalize_time(e.get("start_time")) or normalize_time(SLOT_TIMES[slot][0])
        en = normalize_time(e.get("end_time")) or normalize_time(SLOT_TIMES[slot][1])
        code = slug_code(e["title"], e["semester"])
        room = room_name(e.get("room"))
        teacher = teacher_email(e.get("teacher"))
        key = (e["semester"], e["section"], e["day"], code, st, en, teacher, room)
        if key not in merged:
            merged[key] = {
                **e,
                "slot": slot,
                "start_time": st,
                "end_time": en,
            }
    return sorted(
        merged.values(),
        key=lambda x: (x["semester"], x["section"], x["day"], x["start_time"], x["title"]),
    )


def parse_pdf(path: Path) -> list[dict]:
    out: list[dict] = []
    with pdfplumber.open(path) as pdf:
        for day, page in enumerate(pdf.pages[:5], start=1):
            out.extend(parse_page_table(page, day))
    # One course per (day, slot, section row) from the grid.
    seen: set[tuple] = set()
    uniq: list[dict] = []
    for e in out:
        key = (e["day"], e["slot"], e["semester"], e["section"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(e)
    return consolidate_entries(uniq)


def slug_code(title: str, sem: int) -> str:
    words = re.findall(r"[A-Za-z0-9]+", title)
    abb = "".join(w[:3] for w in words[:4]).upper()
    return f"S{sem}-{abb[:12]}"


def teacher_email(name: str | None) -> str:
    if not name:
        return "unknown@numl.edu.pk"
    raw = re.sub(r"^(Mr\.|Ms\.|Dr\.)\s*", "", name).lower()
    parts = re.split(r"\s+", raw)
    if len(parts) == 1:
        local = parts[0]
    else:
        local = f"{parts[0]}.{parts[-1]}"
    local = re.sub(r"[^a-z.]", "", local)
    return f"{local}@numl.edu.pk"


def room_name(room: str | None) -> str:
    if not room:
        return "CR-21"
    room = room.strip()
    if room.startswith("CR-"):
        return room.split()[0]
    if "CR-" in room:
        m = re.search(r"CR-\d+", room)
        if m:
            return m.group(0)
    for prefix in ("CS Lab", "SE Lab", "DLD Lab"):
        if room.startswith(prefix):
            return room.split(" - ")[0].strip()
    return room.split()[0] if room else "CR-21"


def room_type(room: str) -> str:
    low = room.lower()
    if "lab" in low or low.startswith("cs ") or low.startswith("se ") or "dld" in low:
        return "computer_lab"
    return "standard_classroom"


def course_type(title: str) -> str:
    return "lab" if re.search(r"\bLab\b", title, re.I) else "theory"


def section_label(sem: int, sec: str) -> str:
    return f"{sem}·{sec}"


def sql_escape(s: str) -> str:
    return s.replace("'", "''")


def build_sql(entries: list[dict]) -> str:
    teachers = sorted({e["teacher"] for e in entries if e.get("teacher")})
    rooms = sorted({room_name(e.get("room")) for e in entries})
    courses: dict[str, str] = {}
    for e in entries:
        code = slug_code(e["title"], e["semester"])
        courses[code] = e["title"]

    sem_secs = sorted({(e["semester"], e["section"]) for e in entries})

    lines = [
        "-- =============================================================================",
        "-- DEV ONLY: Lahore · Computer Science · Spring 2026 (Morning BSCS)",
        "-- Generated from official timetable PDF by scripts/build_lahore_cs_seed.py",
        "-- Replaces dev_dummy_lahore_cs.sql and dev_section_a_5th_classes.sql",
        "--",
        "-- Run in Supabase SQL Editor after NUML institution + CS department exist.",
        "-- Safe to re-run: removes prior lahore-computer-science workspace first.",
        "-- =============================================================================",
        "",
        "begin;",
        "",
        "do $seed$",
        "declare",
        "  v_inst uuid;",
        "  v_dept uuid;",
        "  v_year uuid;",
        "  v_term uuid;",
        "  v_program uuid;",
        "  v_ws uuid;",
        "  v_old_ws uuid;",
        "  v_tt uuid;",
        "  tid uuid;",
        "  cid uuid;",
        "  rid uuid;",
        "  sid uuid;",
        "  oid uuid;",
        "  e record;",
        "begin",
        "  select id into v_inst from public.institutions",
        "  where code = 'NUML' and deleted_at is null limit 1;",
        "  if v_inst is null then",
        "    raise exception 'NUML institution missing — complete admin onboarding first.';",
        "  end if;",
        "",
        "  select id into v_dept from public.departments",
        "  where institution_id = v_inst and slug = 'computer-science' and deleted_at is null limit 1;",
        "  if v_dept is null then",
        "    raise exception 'Computer Science department missing.';",
        "  end if;",
        "",
        "  select id into v_old_ws from public.workspaces",
        "  where slug = 'lahore-computer-science' limit 1;",
        "  if v_old_ws is not null then",
        "    delete from public.scheduled_classes sc",
        "    using public.timetable_versions tv",
        "    where sc.timetable_version_id = tv.id and tv.workspace_id = v_old_ws;",
        "    delete from public.timetable_versions where workspace_id = v_old_ws;",
        "    delete from public.course_offerings where workspace_id = v_old_ws;",
        "    if exists (",
        "      select 1 from information_schema.tables",
        "      where table_schema = 'public' and table_name = 'students'",
        "    ) then",
        "      update public.students",
        "      set workspace_id = null, semester_id = null, section_id = null",
        "      where workspace_id = v_old_ws;",
        "    end if;",
        "    delete from public.workspaces where id = v_old_ws;",
        "  end if;",
        "",
        "  select id into v_year from public.academic_years",
        "  where institution_id = v_inst and label = '2025–2026' and deleted_at is null;",
        "  if v_year is null then",
        "    insert into public.academic_years (institution_id, label, starts_on, ends_on, is_current)",
        "    values (v_inst, '2025–2026', '2025-09-01', '2026-08-31', true)",
        "    returning id into v_year;",
        "  end if;",
        "",
        "  select id into v_term from public.academic_terms",
        "  where academic_year_id = v_year and name = 'Spring' and deleted_at is null;",
        "  if v_term is null then",
        "    insert into public.academic_terms (academic_year_id, name, starts_on, ends_on)",
        "    values (v_year, 'Spring', '2026-01-15', '2026-05-31')",
        "    returning id into v_term;",
        "  end if;",
        "",
        "  select id into v_program from public.programs",
        "  where department_id = v_dept and code = 'BSCS' and deleted_at is null;",
        "  if v_program is null then",
        "    insert into public.programs (department_id, name, code, degree_level)",
        "    values (v_dept, 'BS Computer Science', 'BSCS', 'undergraduate')",
        "    returning id into v_program;",
        "  end if;",
        "",
        "  insert into public.workspaces (institution_id, department_id, academic_year_id, name, slug)",
        "  values (v_inst, v_dept, v_year, 'Lahore · Computer Science', 'lahore-computer-science')",
        "  returning id into v_ws;",
        "  insert into public.workspace_settings (",
        "    workspace_id, semester_count, lecture_duration_minutes, break_duration_minutes",
        "  ) values (v_ws, 8, 80, 10);",
        "  update public.institutions set city = 'Lahore' where id = v_inst;",
        "",
        "  create temp table _seed_class (",
        "    name text primary key,",
        "    building text not null default 'CS Block',",
        "    floor text not null default '—',",
        "    room_type text not null",
        "  ) on commit drop;",
        "  create temp table _seed_teacher (email text primary key, full_name text not null) on commit drop;",
        "  create temp table _seed_course (code text primary key, title text not null, course_type text not null) on commit drop;",
        "  create temp table _seed_slot (",
        "    sem int not null,",
        "    sec text not null,",
        "    day int not null check (day between 1 and 5),",
        "    start_time time not null,",
        "    end_time time not null,",
        "    course_code text not null,",
        "    room text not null,",
        "    teacher_email text not null,",
        "    primary key (sem, sec, day, start_time, end_time, course_code)",
        "  ) on commit drop;",
        "",
    ]

    for name in rooms:
        rt = room_type(name)
        floor = "Third Floor" if "III" in name else ("Second Floor" if "II" in name or "I" in name else "First Floor")
        lines.append(
            f"  insert into _seed_class (name, floor, room_type) values ('{sql_escape(name)}', '{sql_escape(floor)}', '{rt}');"
        )
    lines.append("")
    for t in teachers:
        lines.append(
            f"  insert into _seed_teacher (email, full_name) values ('{sql_escape(teacher_email(t))}', '{sql_escape(t)}');"
        )
    lines.append("")
    for code, title in sorted(courses.items()):
        ct = course_type(title)
        lines.append(
            f"  insert into _seed_course (code, title, course_type) values ('{sql_escape(code)}', '{sql_escape(title)}', '{ct}');"
        )
    lines.append("")

    for e in entries:
        code = slug_code(e["title"], e["semester"])
        r = room_name(e.get("room"))
        em = teacher_email(e.get("teacher"))
        slot = e["slot"]
        st, en = e.get("start_time"), e.get("end_time")
        if not st or not en or st == "None" or en == "None":
            st, en = SLOT_TIMES[slot]
        lines.append(
            "  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values "
            f"({e['semester']}, '{sql_escape(e['section'])}', {e['day']}, '{st}', '{en}', "
            f"'{sql_escape(code)}', '{sql_escape(r)}', '{sql_escape(em)}');"
        )

    lines.extend(
        textwrap.dedent(
            """
              for e in select distinct sem from _seed_slot order by sem loop
                insert into public.semesters (
                  workspace_id, program_id, academic_year_id, academic_term_id,
                  number, name, semester_type
                )
                select v_ws, v_program, v_year, v_term, e.sem, e.sem || ' Semester', 'regular'
                where not exists (
                  select 1 from public.semesters s
                  where s.workspace_id = v_ws and s.number = e.sem and s.deleted_at is null
                );
              end loop;

              insert into public.classrooms (institution_id, name, building, floor, capacity, room_type)
              select v_inst, c.name, c.building, c.floor, 50, c.room_type
              from _seed_class c
              where not exists (
                select 1 from public.classrooms x
                where x.institution_id = v_inst and x.name = c.name and x.deleted_at is null
              );

              update public.classrooms cl
              set capacity = greatest(cl.capacity, 50)
              from _seed_class c
              where cl.institution_id = v_inst
                and cl.name = c.name
                and cl.deleted_at is null
                and cl.capacity < 50;

              insert into public.teachers (workspace_id, department_id, full_name, official_email, designation, qualification)
              select v_ws, v_dept, t.full_name, t.email,
                case when t.full_name like 'Dr.%' then 'Assistant Professor' else 'Lecturer' end,
                '—'
              from _seed_teacher t;

              insert into public.courses (
                workspace_id, department_id, code, title, credit_hours, course_type, weekly_sessions,
                required_room_type
              )
              select v_ws, v_dept, c.code, c.title, 3.0, c.course_type,
                case when c.course_type = 'lab' then 1 else 2 end,
                case when c.course_type = 'lab' then 'computer_lab' else null end
              from _seed_course c;

              for e in select distinct sem, sec from _seed_slot order by 1, 2 loop
                insert into public.sections (workspace_id, semester_id, program_id, name, capacity, student_count)
                select v_ws, sem.id, v_program, e.sem || '·' || e.sec, 40, 38
                from public.semesters sem
                where sem.workspace_id = v_ws and sem.number = e.sem and sem.deleted_at is null;
              end loop;

              for e in select * from _seed_course loop
                insert into public.course_semester_links (course_id, semester_id)
                select c.id, sem.id
                from public.courses c
                join public.semesters sem on sem.workspace_id = v_ws
                  and sem.number = (regexp_match(e.code, '^S(\\d+)-'))[1]::int
                where c.workspace_id = v_ws and c.code = e.code
                on conflict do nothing;
              end loop;

              insert into public.course_offerings (workspace_id, course_id, semester_id, section_id, teacher_id, weekly_sessions, duration_minutes)
              select distinct on (sec.id, c.id)
                v_ws, c.id, sem.id, sec.id, t.id,
                case when c.course_type = 'lab' then 1 else 2 end,
                (extract(epoch from (slot.end_time - slot.start_time)) / 60)::int
              from _seed_slot slot
              join public.courses c on c.workspace_id = v_ws and c.code = slot.course_code
              join public.semesters sem on sem.workspace_id = v_ws and sem.number = slot.sem
              join public.sections sec on sec.workspace_id = v_ws and sec.name = slot.sem || '·' || slot.sec
              join public.teachers t on t.workspace_id = v_ws and t.official_email = slot.teacher_email
              order by sec.id, c.id, slot.day, slot.start_time;

              insert into public.timetable_versions (workspace_id, academic_term_id, label, status, published_at)
              values (v_ws, v_term, 'Spring 2026 · Morning BSCS', 'published', timezone('utc', now()))
              returning id into v_tt;

              execute 'alter table public.scheduled_classes disable trigger scheduled_classes_enforce_constraints';

              insert into public.scheduled_classes (
                timetable_version_id, course_offering_id, course_id, teacher_id, section_id, classroom_id,
                day_of_week, start_time, end_time, source
              )
              select distinct on (slot.sem, slot.sec, slot.day, slot.start_time, slot.end_time, slot.course_code)
                v_tt, off.id, c.id, t.id, sec.id, cl.id,
                slot.day, slot.start_time, slot.end_time, 'manual'
              from _seed_slot slot
              join public.courses c on c.workspace_id = v_ws and c.code = slot.course_code
              join public.semesters sem on sem.workspace_id = v_ws and sem.number = slot.sem
              join public.sections sec on sec.workspace_id = v_ws and sec.name = slot.sem || '·' || slot.sec
              join public.teachers t on t.workspace_id = v_ws and t.official_email = slot.teacher_email
              join public.classrooms cl on cl.institution_id = v_inst and cl.name = slot.room and cl.deleted_at is null
              join public.course_offerings off
                on off.section_id = sec.id and off.course_id = c.id and off.deleted_at is null
              order by slot.sem, slot.sec, slot.day, slot.start_time, slot.end_time, slot.course_code;

              execute 'alter table public.scheduled_classes enable trigger scheduled_classes_enforce_constraints';

              raise notice 'Lahore CS Spring 2026 seed OK — % slots, workspace %',
                (select count(*) from _seed_slot), v_ws;
            end $seed$;

            commit;
            """
        ).splitlines()
    )
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    entries = parse_pdf(args.pdf)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(build_sql(entries), encoding="utf-8")
    print(f"Wrote {len(entries)} class slots → {args.out}")


if __name__ == "__main__":
    main()