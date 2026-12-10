-- SmartKids Academy database foundation (Supabase / PostgreSQL)
-- Run this in Supabase Dashboard -> SQL Editor.
-- Public signup is limited to student/teacher. Admin role is assigned by a trusted owner.

create type public.app_role as enum ('student', 'teacher', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.learning_progress (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  activity_key text not null,
  points integer not null default 0 check (points >= 0),
  completed boolean not null default false,
  score integer check (score between 0 and 100),
  created_at timestamptz not null default now(),
  unique(student_id, activity_key)
);

create table public.classes (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.class_students (
  class_id bigint not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(class_id, student_id)
);

create table public.assignments (
  id bigint generated always as identity primary key,
  class_id bigint not null references public.classes(id) on delete cascade,
  title text not null,
  instructions text not null default '',
  due_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.learning_progress enable row level security;
alter table public.classes enable row level security;
alter table public.class_students enable row level security;
alter table public.assignments enable row level security;

-- New profile rows derive name from signup metadata; role is always student by default.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'student');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Users may read their own profile. Teachers/admins can read profiles in future
-- only after explicit scoped policies are added for assigned classes.
create policy "Users read own profile" on public.profiles
for select using (auth.uid() = id);
create policy "Users update own name only" on public.profiles
for update using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Students read own progress" on public.learning_progress
for select using (auth.uid() = student_id);
create policy "Students insert own progress" on public.learning_progress
for insert with check (auth.uid() = student_id);
create policy "Students update own progress" on public.learning_progress
for update using (auth.uid() = student_id)
with check (auth.uid() = student_id);

create policy "Teachers manage own classes" on public.classes
for all using (auth.uid() = teacher_id)
with check (auth.uid() = teacher_id);

create policy "Students see their class links" on public.class_students
for select using (auth.uid() = student_id);
create policy "Teachers see own class links" on public.class_students
for select using (exists (
  select 1 from public.classes c
  where c.id = class_id and c.teacher_id = auth.uid()
));

create policy "Class teachers manage assignments" on public.assignments
for all using (exists (
  select 1 from public.classes c
  where c.id = class_id and c.teacher_id = auth.uid()
))
with check (exists (
  select 1 from public.classes c
  where c.id = class_id and c.teacher_id = auth.uid()
));

-- IMPORTANT: Promote the first administrator manually from the SQL editor
-- after registering the intended owner account:
-- update public.profiles set role = 'admin' where id = 'AUTH-USER-UUID';

-- Role-aware workspace policies and column-level profile protection.
-- Run this complete file in a fresh Supabase project, or run this section
-- after the original schema if the tables already exist.

create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;
revoke all on function public.current_app_role() from public;
grant execute on function public.current_app_role() to authenticated;

-- Prevent a user from changing their own role through the profile update API.
drop policy if exists "Users update own name only" on public.profiles;
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
create policy "Users update own name only" on public.profiles
for update to authenticated using (auth.uid() = id)
with check (auth.uid() = id);
create policy "Admins read all profiles" on public.profiles
for select to authenticated using (public.current_app_role() = 'admin');

-- Admins may view platform classes; teachers may manage only their own.
create policy "Admins read all classes" on public.classes
for select to authenticated using (public.current_app_role() = 'admin');
create policy "Admins read class memberships" on public.class_students
for select to authenticated using (public.current_app_role() = 'admin');
create policy "Admins read assignments" on public.assignments
for select to authenticated using (public.current_app_role() = 'admin');

-- Students can read assignments belonging to a class in which they are enrolled.
create policy "Enrolled students read assignments" on public.assignments
for select to authenticated using (exists (
  select 1 from public.class_students cs
  where cs.class_id = assignments.class_id and cs.student_id = auth.uid()
));

-- A trusted administrator may change accounts between student and teacher.
-- This RPC deliberately does not permit creating another administrator.
create or replace function public.admin_set_profile_role(target_user_id uuid, new_role text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.current_app_role() <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if new_role not in ('student', 'teacher') then
    raise exception 'Only student and teacher roles can be assigned here';
  end if;
  update public.profiles
    set role = new_role::public.app_role
    where id = target_user_id;
  if not found then
    raise exception 'User profile not found';
  end if;
end;
$$;
revoke all on function public.admin_set_profile_role(uuid, text) from public;
grant execute on function public.admin_set_profile_role(uuid, text) to authenticated;
create policy "Enrolled students read their classes" on public.classes
for select to authenticated using (exists (
  select 1 from public.class_students cs
  where cs.class_id = classes.id and cs.student_id = auth.uid()
));

-- Class enrollment management (v4): administrators enroll learners in classes.
create or replace function public.admin_enroll_student(target_class_id bigint, target_student_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.current_app_role() <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if not exists (select 1 from public.classes where id = target_class_id) then
    raise exception 'Class not found';
  end if;
  if not exists (select 1 from public.profiles where id = target_student_id and role = 'student') then
    raise exception 'Select a valid student account';
  end if;
  insert into public.class_students(class_id, student_id)
  values (target_class_id, target_student_id)
  on conflict (class_id, student_id) do nothing;
end;
$$;
revoke all on function public.admin_enroll_student(bigint, uuid) from public;
grant execute on function public.admin_enroll_student(bigint, uuid) to authenticated;

-- Teachers can see the names of students enrolled in their own classes only.
create policy "Teachers read profiles of their enrolled students" on public.profiles
for select to authenticated using (
  role = 'student' and exists (
    select 1 from public.class_students cs
    join public.classes c on c.id = cs.class_id
    where cs.student_id = profiles.id and c.teacher_id = auth.uid()
  )
);

-- SmartKids Academy v5: richer cloud learning analytics and assignment workflow.
alter table public.learning_progress add column if not exists quizzes integer not null default 0 check (quizzes >= 0);
alter table public.learning_progress add column if not exists correct integer not null default 0 check (correct >= 0);
alter table public.learning_progress add column if not exists streak integer not null default 0 check (streak between 0 and 3650);
alter table public.learning_progress add column if not exists completed_activities text[] not null default '{}';

create table if not exists public.assignment_submissions (
  id bigint generated always as identity primary key,
  assignment_id bigint not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  response text not null check (char_length(response) between 1 and 5000),
  submitted_at timestamptz not null default now(),
  score integer check (score between 0 and 100),
  teacher_feedback text not null default '' check (char_length(teacher_feedback) <= 2000),
  graded_at timestamptz,
  unique(assignment_id, student_id)
);
alter table public.assignment_submissions enable row level security;

drop policy if exists "Students submit their own work" on public.assignment_submissions;
create policy "Students submit their own work" on public.assignment_submissions
for insert to authenticated with check (
  student_id = auth.uid() and public.current_app_role() = 'student' and exists (
    select 1 from public.assignments a join public.class_students cs on cs.class_id = a.class_id
    where a.id = assignment_id and cs.student_id = auth.uid()
  )
);
drop policy if exists "Students view own submissions" on public.assignment_submissions;
create policy "Students view own submissions" on public.assignment_submissions
for select to authenticated using (student_id = auth.uid());
drop policy if exists "Students update own ungraded submissions" on public.assignment_submissions;
create policy "Students update own ungraded submissions" on public.assignment_submissions
for update to authenticated using (student_id = auth.uid() and score is null)
with check (student_id = auth.uid() and score is null);
drop policy if exists "Teachers view submissions for own classes" on public.assignment_submissions;
create policy "Teachers view submissions for own classes" on public.assignment_submissions
for select to authenticated using (exists (
  select 1 from public.assignments a join public.classes c on c.id = a.class_id
  where a.id = assignment_id and c.teacher_id = auth.uid()
));

create or replace function public.teacher_grade_submission(target_submission_id bigint, awarded_score integer, feedback_text text default '')
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.current_app_role() <> 'teacher' then raise exception 'Teacher access required'; end if;
  if awarded_score < 0 or awarded_score > 100 or char_length(coalesce(feedback_text,'')) > 2000 then raise exception 'Invalid grade or feedback'; end if;
  update public.assignment_submissions s set score = awarded_score, teacher_feedback = coalesce(feedback_text,''), graded_at = now()
  from public.assignments a join public.classes c on c.id = a.class_id
  where s.id = target_submission_id and s.assignment_id = a.id and c.teacher_id = auth.uid();
  if not found then raise exception 'Submission not found in your classes'; end if;
end;
$$;
revoke all on function public.teacher_grade_submission(bigint, integer, text) from public;
grant execute on function public.teacher_grade_submission(bigint, integer, text) to authenticated;

-- Students can see only their own cloud progress; administrators may inspect aggregate records.
drop policy if exists "Admins read all learning progress" on public.learning_progress;
create policy "Admins read all learning progress" on public.learning_progress
for select to authenticated using (public.current_app_role() = 'admin');
