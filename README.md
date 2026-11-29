# NUML ASMP

We're building this as a group project to tackle timetable and resource scheduling at NUML. Right now most departments juggle Excel sheets, chat groups, and manual room booking. That works until it doesn't, usually a week before classes start.

ASMP is our attempt to put the important pieces in one system: a department workspace where you set up teachers, courses, sections, and classrooms, then build and publish a weekly timetable. We store everything in Postgres (Supabase) so we can add student or teacher apps later without copying data by hand.

This repository is the admin side, built with Next.js. HoDs and department staff are the main users. Campus and program setup (e.g. Lahore, Computer Science) happens through onboarding; from there you manage invites for teachers, edit courses, place sections on the grid, and publish a timetable when it's ready. Events and scheduling requests sit in the same workspace so changes don't live in a separate notebook.

Auth and deployment are still in progress. The goal for us is a tool NUML can actually use, not a demo that dies after the semester.