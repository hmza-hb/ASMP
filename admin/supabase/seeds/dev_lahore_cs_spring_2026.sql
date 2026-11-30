-- =============================================================================
-- DEV ONLY: Lahore · Computer Science · Spring 2026 (Morning BSCS)
-- Generated from official timetable PDF by scripts/build_lahore_cs_seed.py
-- Replaces dev_dummy_lahore_cs.sql and dev_section_a_5th_classes.sql
--
-- Run in Supabase SQL Editor after NUML institution + CS department exist.
-- Safe to re-run: removes prior lahore-computer-science workspace first.
-- =============================================================================

begin;

do $seed$
declare
  v_inst uuid;
  v_dept uuid;
  v_year uuid;
  v_term uuid;
  v_program uuid;
  v_ws uuid;
  v_old_ws uuid;
  v_tt uuid;
  tid uuid;
  cid uuid;
  rid uuid;
  sid uuid;
  oid uuid;
  e record;
begin
  select id into v_inst from public.institutions
  where code = 'NUML' and deleted_at is null limit 1;
  if v_inst is null then
    raise exception 'NUML institution missing — complete admin onboarding first.';
  end if;

  select id into v_dept from public.departments
  where institution_id = v_inst and slug = 'computer-science' and deleted_at is null limit 1;
  if v_dept is null then
    raise exception 'Computer Science department missing.';
  end if;

  select id into v_old_ws from public.workspaces
  where slug = 'lahore-computer-science' limit 1;
  if v_old_ws is not null then
    delete from public.scheduled_classes sc
    using public.timetable_versions tv
    where sc.timetable_version_id = tv.id and tv.workspace_id = v_old_ws;
    delete from public.timetable_versions where workspace_id = v_old_ws;
    delete from public.course_offerings where workspace_id = v_old_ws;
    if exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'students'
    ) then
      update public.students
      set workspace_id = null, semester_id = null, section_id = null
      where workspace_id = v_old_ws;
    end if;
    delete from public.workspaces where id = v_old_ws;
  end if;

  select id into v_year from public.academic_years
  where institution_id = v_inst and label = '2025–2026' and deleted_at is null;
  if v_year is null then
    insert into public.academic_years (institution_id, label, starts_on, ends_on, is_current)
    values (v_inst, '2025–2026', '2025-09-01', '2026-08-31', true)
    returning id into v_year;
  end if;

  select id into v_term from public.academic_terms
  where academic_year_id = v_year and name = 'Spring' and deleted_at is null;
  if v_term is null then
    insert into public.academic_terms (academic_year_id, name, starts_on, ends_on)
    values (v_year, 'Spring', '2026-01-15', '2026-05-31')
    returning id into v_term;
  end if;

  select id into v_program from public.programs
  where department_id = v_dept and code = 'BSCS' and deleted_at is null;
  if v_program is null then
    insert into public.programs (department_id, name, code, degree_level)
    values (v_dept, 'BS Computer Science', 'BSCS', 'undergraduate')
    returning id into v_program;
  end if;

  insert into public.workspaces (institution_id, department_id, academic_year_id, name, slug)
  values (v_inst, v_dept, v_year, 'Lahore · Computer Science', 'lahore-computer-science')
  returning id into v_ws;
  insert into public.workspace_settings (
    workspace_id, semester_count, lecture_duration_minutes, break_duration_minutes
  ) values (v_ws, 8, 80, 10);
  update public.institutions set city = 'Lahore' where id = v_inst;

  create temp table _seed_class (
    name text primary key,
    building text not null default 'CS Block',
    floor text not null default '—',
    room_type text not null
  ) on commit drop;
  create temp table _seed_teacher (email text primary key, full_name text not null) on commit drop;
  create temp table _seed_course (code text primary key, title text not null, course_type text not null) on commit drop;
  create temp table _seed_slot (
    sem int not null,
    sec text not null,
    day int not null check (day between 1 and 5),
    start_time time not null,
    end_time time not null,
    course_code text not null,
    room text not null,
    teacher_email text not null,
    primary key (sem, sec, day, start_time, end_time, course_code)
  ) on commit drop;

  insert into _seed_class (name, floor, room_type) values ('CR-07', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-21', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-25', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-27', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-29', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-30', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-32', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-35', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CR-36', 'First Floor', 'standard_classroom');
  insert into _seed_class (name, floor, room_type) values ('CS Lab I', 'Second Floor', 'computer_lab');
  insert into _seed_class (name, floor, room_type) values ('CS Lab II', 'Second Floor', 'computer_lab');
  insert into _seed_class (name, floor, room_type) values ('CS Lab III', 'Third Floor', 'computer_lab');
  insert into _seed_class (name, floor, room_type) values ('DLD Lab', 'First Floor', 'computer_lab');
  insert into _seed_class (name, floor, room_type) values ('SE Lab I', 'Second Floor', 'computer_lab');

  insert into _seed_teacher (email, full_name) values ('hafiz.fahad@numl.edu.pk', 'Dr. Hafiz M. Fahad');
  insert into _seed_teacher (email, full_name) values ('hammad.safdar@numl.edu.pk', 'Dr. Hammad Safdar');
  insert into _seed_teacher (email, full_name) values ('muhammad.aqeel@numl.edu.pk', 'Dr. Muhammad Aqeel');
  insert into _seed_teacher (email, full_name) values ('muhammad.irfan@numl.edu.pk', 'Dr. Muhammad Irfan');
  insert into _seed_teacher (email, full_name) values ('muhammad.waqas@numl.edu.pk', 'Dr. Muhammad Waqas');
  insert into _seed_teacher (email, full_name) values ('nadeem.azhar@numl.edu.pk', 'Dr. Nadeem Azhar');
  insert into _seed_teacher (email, full_name) values ('adeel.anjum@numl.edu.pk', 'Mr. Adeel Anjum');
  insert into _seed_teacher (email, full_name) values ('aleem.ali@numl.edu.pk', 'Mr. Aleem Ali');
  insert into _seed_teacher (email, full_name) values ('anas.ali@numl.edu.pk', 'Mr. Anas Ali');
  insert into _seed_teacher (email, full_name) values ('hamid.manzoor@numl.edu.pk', 'Mr. Hamid Manzoor');
  insert into _seed_teacher (email, full_name) values ('mohsin.abbas@numl.edu.pk', 'Mr. Mohsin Abbas');
  insert into _seed_teacher (email, full_name) values ('muhammad.daniyal@numl.edu.pk', 'Mr. Muhammad Daniyal');
  insert into _seed_teacher (email, full_name) values ('muhammad.tajamal@numl.edu.pk', 'Mr. Muhammad Tajamal');
  insert into _seed_teacher (email, full_name) values ('muhammad.yousif@numl.edu.pk', 'Mr. Muhammad Yousif');
  insert into _seed_teacher (email, full_name) values ('nasir.ghaffar@numl.edu.pk', 'Mr. Nasir Ghaffar');
  insert into _seed_teacher (email, full_name) values ('salahuddin.iqbal@numl.edu.pk', 'Mr. Salahuddin Iqbal');
  insert into _seed_teacher (email, full_name) values ('syed.ali@numl.edu.pk', 'Mr. Syed Haider Ali');
  insert into _seed_teacher (email, full_name) values ('tahir.mehmood@numl.edu.pk', 'Mr. Tahir Mehmood');
  insert into _seed_teacher (email, full_name) values ('umair.aslam@numl.edu.pk', 'Mr. Umair Aslam');
  insert into _seed_teacher (email, full_name) values ('usman.janjua@numl.edu.pk', 'Mr. Usman Janjua');
  insert into _seed_teacher (email, full_name) values ('zaheer.fida@numl.edu.pk', 'Mr. Zaheer Hussain Fida');
  insert into _seed_teacher (email, full_name) values ('afshan.ishfaq@numl.edu.pk', 'Ms. Afshan Ishfaq');
  insert into _seed_teacher (email, full_name) values ('ayesha.khan@numl.edu.pk', 'Ms. Ayesha Khan');
  insert into _seed_teacher (email, full_name) values ('farah.siddique@numl.edu.pk', 'Ms. Farah Siddique');
  insert into _seed_teacher (email, full_name) values ('hira.arshad@numl.edu.pk', 'Ms. Hira Arshad');
  insert into _seed_teacher (email, full_name) values ('humaira.masood@numl.edu.pk', 'Ms. Humaira Masood');
  insert into _seed_teacher (email, full_name) values ('ifrah.saeed@numl.edu.pk', 'Ms. Ifrah Saeed');
  insert into _seed_teacher (email, full_name) values ('jannat.firdous@numl.edu.pk', 'Ms. Jannat ul Firdous');
  insert into _seed_teacher (email, full_name) values ('jaweria.hameed@numl.edu.pk', 'Ms. Jaweria Hameed');
  insert into _seed_teacher (email, full_name) values ('nida.khaliq@numl.edu.pk', 'Ms. Nida Abdul Khaliq');
  insert into _seed_teacher (email, full_name) values ('sadia.rafiq@numl.edu.pk', 'Ms. Sadia Rafiq');
  insert into _seed_teacher (email, full_name) values ('saira.shahid@numl.edu.pk', 'Ms. Saira Shahid');
  insert into _seed_teacher (email, full_name) values ('shagufta.munir@numl.edu.pk', 'Ms. Shagufta Munir');
  insert into _seed_teacher (email, full_name) values ('shamin.sharafat@numl.edu.pk', 'Ms. Shamin Sharafat');
  insert into _seed_teacher (email, full_name) values ('sidra.mushtaq@numl.edu.pk', 'Ms. Sidra Mushtaq');
  insert into _seed_teacher (email, full_name) values ('zahra.naheed@numl.edu.pk', 'Ms. Zahra Naheed');

  insert into _seed_course (code, title, course_type) values ('S1-AIC', 'AICT', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-AICLAB', 'AICT Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S1-APPPHY', 'Applied Physics', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-APPPHYLAB', 'Applied Physics Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S1-FUNENG', 'Functional English', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-ISLSTU', 'Islamic Stud.', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-PAKSTU', 'Pakistan Studies', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-PREMATI', 'Pre-Math I', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-PROFUN', 'Prog. Fundamentals', 'theory');
  insert into _seed_course (code, title, course_type) values ('S1-PROFUNLAB', 'Prog. Fundamentals Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S2-CALANAGEO', 'Calculus & Ana. Geometry', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-CIV', 'Civics', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-CIVCOMENG', 'Civics & Comm. Engage.', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-DISSTR', 'Discrete Structures', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-EXPWRI', 'Expository Writing', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-IDECONPAK', 'Ideology & Const. Pak.', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-OBJORIPRO', 'Object Oriented Prog.', 'theory');
  insert into _seed_course (code, title, course_type) values ('S2-OOPLAB', 'OOP Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S2-PREMATII', 'Pre-Math II', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-DATSTR', 'Data Structures', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-DATSTRLAB', 'Data Structures Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S3-DATSYS', 'Database Systems', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-DATSYSLAB', 'Database Systems Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S3-DIGLOGDES', 'Digital Logic Design', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-DIGMAR', 'Digital Marketing', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-DLDLAB', 'DLD Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S3-FEHEQUR', 'Fehm e Quran', 'theory');
  insert into _seed_course (code, title, course_type) values ('S3-LINALG', 'Linear Algebra', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-ADVPRO', 'Adv. Programming', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-ADVPROLAB', 'Adv. Programming Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S4-AILAB', 'AI Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S4-ARTINT', 'Artificial Intelligence', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-COA', 'COAL', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-COALAB', 'COAL Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S4-PROPRA', 'Professional Practices', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-SOFENG', 'Software Engineering', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-WEBTEC', 'Web Technologies', 'theory');
  insert into _seed_course (code, title, course_type) values ('S4-WEBTECLAB', 'Web Technologies Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S5-COMARC', 'Computer Architecture', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-COMARCLAB', 'Comp. Architecture Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S5-COMNETLAB', 'Computer Networks Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S5-MULCAL', 'Multivariable Calculus', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-OPESYS', 'Operating System', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-OPESYSLAB', 'Operating System Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S5-STAPRO', 'Stats & Probability', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-TECBUSWRI', 'Tech. Business Writing', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-THEOFAUT', 'Theory of Automata', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-WEBENG', 'Web Engineering', 'theory');
  insert into _seed_course (code, title, course_type) values ('S5-WEBENGLAB', 'Web Engineering Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S6-ADVDATSYS', 'Adv. Database Systems', 'theory');
  insert into _seed_course (code, title, course_type) values ('S6-ADVDBMLAB', 'Adv. DBMS Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S6-ANAOFALG', 'Analysis of Algorithms', 'theory');
  insert into _seed_course (code, title, course_type) values ('S6-MACLEA', 'Machine Learning', 'theory');
  insert into _seed_course (code, title, course_type) values ('S6-MACLEALAB', 'Machine Learning Lab', 'lab');
  insert into _seed_course (code, title, course_type) values ('S6-MOBAPPDEV', 'Mobile App Develop', 'theory');
  insert into _seed_course (code, title, course_type) values ('S6-MOBAPPDEVLAB', 'Mobile App Develop Lab', 'lab');

  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 1, '08:00', '09:20', 'S1-AIC', 'CR-21', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 1, '09:30', '10:50', 'S1-PROFUN', 'CR-21', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 1, '11:00', '12:20', 'S1-FUNENG', 'CR-21', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 1, '12:30', '13:50', 'S1-PAKSTU', 'CR-21', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 2, '08:00', '09:20', 'S1-APPPHY', 'CR-32', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 2, '09:30', '10:50', 'S1-FUNENG', 'CR-32', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 2, '14:00', '15:20', 'S1-PREMATI', 'CR-32', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 2, '15:30', '16:50', 'S1-PREMATI', 'CR-32', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 3, '08:00', '09:20', 'S1-PROFUNLAB', 'CS Lab I', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 3, '09:30', '10:50', 'S1-PROFUNLAB', 'CS Lab I', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 3, '11:00', '12:20', 'S1-APPPHY', 'CR-21', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 3, '12:30', '13:50', 'S1-AIC', 'CR-21', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 4, '08:00', '09:20', 'S1-PAKSTU', 'CR-21', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 4, '09:30', '10:50', 'S1-PROFUN', 'CR-21', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 4, '11:00', '12:20', 'S1-APPPHYLAB', 'CS Lab I', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 4, '12:30', '13:50', 'S1-APPPHYLAB', 'CS Lab I', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 5, '11:00', '13:00', 'S1-ISLSTU', 'CR-21', 'muhammad.irfan@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 5, '14:00', '15:20', 'S1-AICLAB', 'CS Lab III', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M1', 5, '15:30', '16:50', 'S1-AICLAB', 'CS Lab III', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 1, '09:30', '11:40', 'S1-AIC', 'CR-30', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 1, '14:00', '15:20', 'S1-PROFUN', 'CR-21', 'zaheer.fida@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 1, '15:30', '16:50', 'S1-PROFUN', 'CR-21', 'zaheer.fida@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 2, '08:00', '09:20', 'S1-AICLAB', 'CS Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 2, '09:30', '10:50', 'S1-AICLAB', 'CS Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 2, '12:30', '13:50', 'S1-APPPHY', 'CR-32', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 3, '08:00', '10:00', 'S1-ISLSTU', 'CR-21', 'muhammad.irfan@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 3, '12:30', '13:50', 'S1-APPPHY', 'CR-32', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 4, '09:30', '10:50', 'S1-PAKSTU', 'CR-32', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 4, '11:00', '12:20', 'S1-FUNENG', 'CR-21', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 4, '12:30', '13:50', 'S1-FUNENG', 'CR-21', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 4, '14:00', '15:20', 'S1-PROFUNLAB', 'CS Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 4, '15:30', '16:50', 'S1-PROFUNLAB', 'CS Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 5, '08:00', '09:20', 'S1-APPPHYLAB', 'CS Lab II', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 5, '09:30', '10:50', 'S1-APPPHYLAB', 'CS Lab II', 'hafiz.fahad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (1, 'M2', 5, '12:30', '13:50', 'S1-PAKSTU', 'CR-32', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 1, '08:00', '09:20', 'S2-OBJORIPRO', 'CR-25', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 1, '09:30', '10:50', 'S2-IDECONPAK', 'CR-25', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 1, '12:30', '13:50', 'S2-EXPWRI', 'CR-30', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 3, '11:00', '12:20', 'S2-OBJORIPRO', 'CR-07', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 3, '12:30', '13:50', 'S2-IDECONPAK', 'CR-07', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 3, '14:00', '15:20', 'S2-OOPLAB', 'CS Lab III', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 3, '15:30', '16:50', 'S2-OOPLAB', 'CS Lab III', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 4, '08:00', '09:20', 'S2-CALANAGEO', 'CR-27', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 4, '09:30', '10:50', 'S2-EXPWRI', 'CR-27', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 4, '11:00', '12:20', 'S2-DISSTR', 'CR-29', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 4, '12:30', '13:50', 'S2-DISSTR', 'CR-29', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 5, '08:00', '09:20', 'S2-CALANAGEO', 'CR-29', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 5, '09:30', '11:40', 'S2-CIV', 'CR-25', 'nida.khaliq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 5, '09:30', '10:50', 'S2-CIVCOMENG', 'CR-25', 'nida.khaliq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 5, '14:00', '15:20', 'S2-PREMATII', 'CR-32', 'nadeem.azhar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M1', 5, '15:30', '16:50', 'S2-PREMATII', 'CR-32', 'nadeem.azhar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 1, '08:00', '09:20', 'S2-DISSTR', 'CR-29', 'muhammad.waqas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 1, '09:30', '10:50', 'S2-EXPWRI', 'CR-29', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 1, '11:00', '12:20', 'S2-OBJORIPRO', 'CR-07', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 1, '12:30', '13:50', 'S2-OBJORIPRO', 'CR-07', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 2, '11:00', '12:20', 'S2-EXPWRI', 'CR-25', 'sadia.rafiq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 2, '12:30', '13:50', 'S2-CALANAGEO', 'CR-21', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 2, '14:00', '15:20', 'S2-OOPLAB', 'SE Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 2, '15:30', '16:50', 'S2-OOPLAB', 'SE Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 3, '08:00', '09:20', 'S2-DISSTR', 'CR-25', 'muhammad.waqas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 3, '09:30', '10:50', 'S2-IDECONPAK', 'CR-25', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 3, '11:00', '12:00', 'S2-CIV', 'CR-27', 'nida.khaliq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 3, '12:30', '13:50', 'S2-CALANAGEO', 'CR-27', 'nasir.ghaffar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 5, '08:00', '09:00', 'S2-CIV', 'CR-25', 'nida.khaliq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (2, 'M2', 5, '09:30', '10:50', 'S2-IDECONPAK', 'CR-27', 'usman.janjua@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 1, '11:00', '12:20', 'S3-DATSYS', 'CR-29', 'sidra.mushtaq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 1, '14:00', '15:20', 'S3-DIGLOGDES', 'CR-32', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 1, '15:30', '16:50', 'S3-DIGLOGDES', 'CR-32', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 2, '11:00', '12:20', 'S3-FEHEQUR', 'CR-29', 'muhammad.irfan@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 2, '12:30', '13:50', 'S3-LINALG', 'CR-29', 'nadeem.azhar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 2, '14:00', '15:20', 'S3-DATSYSLAB', 'CS Lab II', 'sidra.mushtaq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 2, '15:30', '16:50', 'S3-DATSYSLAB', 'CS Lab II', 'sidra.mushtaq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 3, '08:00', '09:20', 'S3-DATSTRLAB', 'SE Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 3, '09:30', '10:50', 'S3-DATSTRLAB', 'SE Lab I', 'muhammad.daniyal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 3, '12:30', '13:50', 'S3-LINALG', 'CR-29', 'nadeem.azhar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 4, '08:00', '09:20', 'S3-DIGMAR', 'CR-25', 'umair.aslam@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 4, '09:30', '10:50', 'S3-DIGMAR', 'CR-25', 'umair.aslam@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 4, '11:00', '12:20', 'S3-DLDLAB', 'DLD Lab', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 4, '12:30', '13:50', 'S3-DLDLAB', 'DLD Lab', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 5, '08:00', '09:20', 'S3-DATSYS', 'CR-32', 'sidra.mushtaq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 5, '09:30', '10:50', 'S3-DATSTR', 'CR-32', 'jaweria.hameed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M1', 5, '11:00', '12:20', 'S3-DATSTR', 'CR-32', 'jaweria.hameed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 1, '08:00', '09:20', 'S3-DATSTR', 'CR-32', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 1, '09:30', '10:50', 'S3-DIGLOGDES', 'CR-32', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 1, '11:00', '12:20', 'S3-DATSYS', 'CR-27', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 1, '12:30', '13:50', 'S3-LINALG', 'CR-27', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 2, '11:00', '12:20', 'S3-DIGLOGDES', 'CR-30', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 2, '12:30', '13:50', 'S3-LINALG', 'CR-30', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 2, '14:00', '15:20', 'S3-DATSTRLAB', 'CS Lab I', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 2, '15:30', '16:50', 'S3-DATSTRLAB', 'CS Lab I', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 3, '08:00', '09:20', 'S3-DLDLAB', 'DLD Lab', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 3, '09:30', '10:50', 'S3-DLDLAB', 'DLD Lab', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 3, '11:00', '12:20', 'S3-DATSTR', 'CR-25', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 4, '08:00', '09:20', 'S3-DATSYSLAB', 'CS Lab I', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 4, '09:30', '10:50', 'S3-DATSYSLAB', 'CS Lab I', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 5, '08:00', '09:20', 'S3-FEHEQUR', 'CR-27', 'muhammad.irfan@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 5, '09:30', '10:50', 'S3-DIGMAR', 'CR-29', 'umair.aslam@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 5, '11:00', '12:20', 'S3-DIGMAR', 'CR-29', 'umair.aslam@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (3, 'M2', 5, '12:30', '13:50', 'S3-DATSYS', 'CR-25', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'A', 3, '08:00', '09:20', 'S4-WEBTECLAB', 'CS Lab II', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'A', 3, '09:30', '10:50', 'S4-WEBTECLAB', 'CS Lab II', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'A', 3, '11:00', '12:20', 'S4-COA', 'CR-35', 'muhammad.yousif@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'A', 3, '12:30', '13:50', 'S4-ARTINT', 'CR-35', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'B', 3, '11:00', '12:20', 'S4-ADVPROLAB', 'CS Lab II', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'B', 3, '12:30', '13:50', 'S4-ADVPROLAB', 'CS Lab II', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'B', 3, '14:00', '15:20', 'S4-WEBTEC', 'CR-35', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'B', 3, '15:30', '16:50', 'S4-WEBTEC', 'CR-35', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 1, '08:00', '09:20', 'S4-WEBTEC', 'CR-36', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 1, '09:30', '10:50', 'S4-SOFENG', 'CR-36', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 1, '11:00', '12:20', 'S4-ADVPROLAB', 'CS Lab II', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 1, '12:30', '13:50', 'S4-ADVPROLAB', 'CS Lab II', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 2, '08:00', '09:20', 'S4-COALAB', 'SE Lab I', 'muhammad.yousif@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 2, '09:30', '10:50', 'S4-COALAB', 'SE Lab I', 'muhammad.yousif@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 2, '11:00', '12:20', 'S4-ARTINT', 'CR-36', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 2, '12:30', '13:50', 'S4-SOFENG', 'CR-36', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 4, '11:00', '12:20', 'S4-COA', 'CR-36', 'muhammad.yousif@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 4, '12:30', '13:50', 'S4-ADVPRO', 'CR-36', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 4, '14:00', '15:20', 'S4-AILAB', 'SE Lab I', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 4, '15:30', '16:50', 'S4-AILAB', 'SE Lab I', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 5, '08:00', '09:20', 'S4-ADVPRO', 'CR-36', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 5, '09:30', '10:50', 'S4-WEBTEC', 'CR-36', 'adeel.anjum@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 5, '11:00', '12:20', 'S4-PROPRA', 'CR-36', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M1', 5, '12:30', '13:50', 'S4-PROPRA', 'CR-36', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 1, '08:00', '09:20', 'S4-AILAB', 'SE Lab I', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 1, '09:30', '10:50', 'S4-AILAB', 'SE Lab I', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 1, '11:00', '12:20', 'S4-COA', 'CR-35', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 1, '12:30', '13:50', 'S4-PROPRA', 'CR-35', 'jaweria.hameed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 2, '08:00', '09:20', 'S4-COA', 'CR-35', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 2, '09:30', '10:50', 'S4-SOFENG', 'CR-35', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 2, '11:00', '12:20', 'S4-ARTINT', 'CR-35', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 2, '12:30', '13:50', 'S4-ARTINT', 'CR-35', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 4, '08:00', '09:20', 'S4-ADVPRO', 'CR-36', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 4, '09:30', '10:50', 'S4-SOFENG', 'CR-36', 'anas.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 4, '11:00', '12:20', 'S4-COALAB', 'SE Lab I', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 4, '12:30', '13:50', 'S4-COALAB', 'SE Lab I', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 5, '08:00', '09:20', 'S4-WEBTECLAB', 'SE Lab I', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 5, '09:30', '10:50', 'S4-WEBTECLAB', 'SE Lab I', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 5, '11:00', '12:20', 'S4-ADVPRO', 'CR-35', 'shamin.sharafat@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (4, 'M2', 5, '12:30', '13:50', 'S4-PROPRA', 'CR-35', 'jaweria.hameed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '08:00', '09:20', 'S5-COMNETLAB', 'CS Lab II', 'muhammad.tajamal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '09:30', '10:50', 'S5-COMNETLAB', 'CS Lab II', 'muhammad.tajamal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '11:00', '12:20', 'S5-MULCAL', 'CR-32', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '12:30', '13:50', 'S5-OPESYS', 'CR-32', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '14:00', '15:20', 'S5-COMARCLAB', 'CS Lab I', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 1, '15:30', '16:50', 'S5-COMARCLAB', 'CS Lab I', 'aleem.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 2, '08:00', '09:20', 'S5-STAPRO', 'CR-29', 'zahra.naheed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 2, '09:30', '10:50', 'S5-MULCAL', 'CR-29', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 2, '11:00', '12:20', 'S5-WEBENGLAB', 'CS Lab I', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 2, '12:30', '13:50', 'S5-WEBENGLAB', 'CS Lab I', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 3, '08:00', '09:20', 'S5-OPESYS', 'CR-32', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 3, '09:30', '10:50', 'S5-STAPRO', 'CR-32', 'zahra.naheed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 3, '11:00', '12:20', 'S5-THEOFAUT', 'CS Lab I', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 3, '12:30', '13:50', 'S5-THEOFAUT', 'CS Lab I', 'hira.arshad@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 4, '08:00', '09:20', 'S5-COMARC', 'CR-29', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 4, '09:30', '10:50', 'S5-TECBUSWRI', 'CR-35', 'afshan.ishfaq@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 4, '11:00', '12:20', 'S5-WEBENG', 'CR-32', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 5, '08:00', '09:20', 'S5-OPESYSLAB', 'CS Lab I', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 5, '09:30', '10:50', 'S5-OPESYSLAB', 'CS Lab I', 'tahir.mehmood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 5, '11:00', '12:20', 'S5-COMARC', 'CS Lab III', 'muhammad.aqeel@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'A', 5, '12:30', '13:50', 'S5-WEBENG', 'CS Lab III', 'hamid.manzoor@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 1, '08:00', '09:20', 'S5-TECBUSWRI', 'CR-07', 'humaira.masood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 1, '09:30', '10:50', 'S5-TECBUSWRI', 'CR-07', 'humaira.masood@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 1, '12:30', '13:50', 'S5-COMARC', 'CR-25', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 1, '14:00', '15:20', 'S5-OPESYSLAB', 'SE Lab I', 'saira.shahid@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 1, '15:30', '16:50', 'S5-OPESYSLAB', 'SE Lab I', 'saira.shahid@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 2, '08:00', '09:20', 'S5-OPESYS', 'CR-30', 'saira.shahid@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 2, '09:30', '10:50', 'S5-STAPRO', 'CR-07', 'zahra.naheed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 2, '11:00', '12:20', 'S5-WEBENG', 'CR-21', 'hammad.safdar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 2, '12:30', '13:50', 'S5-COMARC', 'CR-25', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 3, '08:00', '09:20', 'S5-COMARCLAB', 'CS Lab III', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 3, '09:30', '10:50', 'S5-COMARCLAB', 'CS Lab III', 'ifrah.saeed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 3, '11:00', '12:20', 'S5-STAPRO', 'CR-29', 'zahra.naheed@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 4, '08:00', '09:20', 'S5-THEOFAUT', 'CR-32', 'zaheer.fida@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 4, '09:30', '10:50', 'S5-MULCAL', 'CR-29', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 4, '11:00', '12:20', 'S5-WEBENG', 'CR-27', 'hammad.safdar@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 4, '12:30', '13:50', 'S5-OPESYS', 'CR-27', 'saira.shahid@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 5, '11:00', '12:20', 'S5-MULCAL', 'CR-30', 'jannat.firdous@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 5, '12:30', '13:50', 'S5-THEOFAUT', 'CR-30', 'zaheer.fida@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 5, '14:00', '15:20', 'S5-WEBENGLAB', 'SE Lab I', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (5, 'B', 5, '15:30', '16:50', 'S5-WEBENGLAB', 'SE Lab I', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 1, '11:00', '12:20', 'S6-MOBAPPDEVLAB', 'SE Lab I', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 1, '12:30', '13:50', 'S6-MOBAPPDEVLAB', 'SE Lab I', 'farah.siddique@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 2, '11:00', '12:20', 'S6-ADVDBMLAB', 'CS Lab II', 'muhammad.waqas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 2, '12:30', '13:50', 'S6-ADVDBMLAB', 'CS Lab II', 'muhammad.waqas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 3, '11:00', '12:20', 'S6-MACLEA', 'CR-36', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 3, '12:30', '13:50', 'S6-MOBAPPDEV', 'CR-36', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 4, '11:00', '12:20', 'S6-ANAOFALG', 'CR-35', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 4, '12:30', '13:50', 'S6-ANAOFALG', 'CR-35', 'shagufta.munir@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 5, '11:00', '12:20', 'S6-MACLEALAB', 'CS Lab II', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'A', 5, '12:30', '13:50', 'S6-MACLEALAB', 'CS Lab II', 'salahuddin.iqbal@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'B', 1, '11:00', '12:20', 'S6-ADVDATSYS', 'CR-36', 'syed.ali@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'B', 3, '12:30', '13:50', 'S6-MACLEALAB', 'SE Lab I', 'ayesha.khan@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'B', 3, '14:00', '15:20', 'S6-MOBAPPDEV', 'CS Lab I', 'mohsin.abbas@numl.edu.pk');
  insert into _seed_slot (sem, sec, day, start_time, end_time, course_code, room, teacher_email) values (6, 'B', 3, '15:30', '16:50', 'S6-MOBAPPDEV', 'CS Lab I', 'mohsin.abbas@numl.edu.pk');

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
      and sem.number = (regexp_match(e.code, '^S(\d+)-'))[1]::int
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

  -- Official NUML grid can overlap teachers/rooms (and PDF cells can duplicate a class).
  -- Constraint trigger is for the admin editor, not for importing the published sheet.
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
