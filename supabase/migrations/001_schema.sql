-- DATC Student Portal schema. Run in Supabase SQL editor or `supabase db push`.
create extension if not exists "pgcrypto";

-- ───────── Tables ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'STUDENT' check (role in ('STUDENT','INSTRUCTOR','ADMIN')),
  id_number text unique,
  subsidy_program text check (subsidy_program in ('TESDA TWSP','PESFA','LGU Voucher','Regular Government Subsidy')),
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  units numeric(3,1) not null default 0,
  lab_hours int not null default 0,
  lecture_hours int not null default 0,
  tuition_fee numeric(10,2) not null default 0   -- used to compute subsidy claimed (assessment value)
);

-- Prerequisites + completions (needed by the prerequisite engine)
create table public.course_prerequisites (
  course_id uuid references public.courses(id) on delete cascade,
  prerequisite_id uuid references public.courses(id) on delete cascade,
  primary key (course_id, prerequisite_id),
  check (course_id <> prerequisite_id)
);
create table public.course_completions (
  student_id uuid references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  completed_on date not null default current_date,
  primary key (student_id, course_id)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  instructor_id uuid references public.profiles(id),
  room text, schedule_days text, schedule_time text,
  max_slots int not null check (max_slots > 0),
  enrolled_slots int not null default 0 check (enrolled_slots >= 0 and enrolled_slots <= max_slots),
  school_year text not null, semester text not null
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  school_year text not null, semester text not null,
  status text not null default 'ENROLLED' check (status in ('PENDING','ENROLLED','CANCELLED')),
  subsidy_tagged boolean not null default false,
  created_at timestamptz not null default now(),
  unique (student_id, class_id)
);

create table public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  date date not null default current_date,
  status text not null check (status in ('PRESENT','ABSENT','LATE','EXCUSED')),
  remarks text,
  unique (class_id, student_id, date)
);

create table public.government_billing_reports (
  id uuid primary key default gen_random_uuid(),
  report_period text not null,
  total_students int not null,
  total_subsidy_claimed numeric(12,2) not null,
  generated_by uuid references public.profiles(id),
  pdf_url text,
  created_at timestamptz not null default now()
);

-- ───────── Helpers ─────────
create or replace function public.auth_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

-- Auto-create profile on signup (role always STUDENT; admins promote via SQL/dashboard)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── Atomic enrollment engine ─────────
-- Validates: duplicate, prerequisites, slot availability. Auto-tags subsidy.
create or replace function public.enroll_student(p_class uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_class public.classes%rowtype;
  v_subsidy text;
  v_missing text;
begin
  if v_uid is null or public.auth_role() <> 'STUDENT' then return 'Only students can enroll.'; end if;
  select * into v_class from public.classes where id = p_class for update;
  if not found then return 'Class not found.'; end if;

  if exists (select 1 from public.enrollments where student_id = v_uid and class_id = p_class and status <> 'CANCELLED') then
    return 'Already enrolled in this class.';
  end if;

  select string_agg(c.code, ', ') into v_missing
  from public.course_prerequisites cp
  join public.courses c on c.id = cp.prerequisite_id
  where cp.course_id = v_class.course_id
    and not exists (select 1 from public.course_completions cc where cc.student_id = v_uid and cc.course_id = cp.prerequisite_id);
  if v_missing is not null then return 'Unfulfilled prerequisites: ' || v_missing; end if;

  if v_class.enrolled_slots >= v_class.max_slots then return 'No slots left in this class.'; end if;

  select subsidy_program into v_subsidy from public.profiles where id = v_uid;

  insert into public.enrollments (student_id, class_id, school_year, semester, status, subsidy_tagged)
  values (v_uid, p_class, v_class.school_year, v_class.semester, 'ENROLLED', v_subsidy is not null)
  on conflict (student_id, class_id) do update set status = 'ENROLLED', subsidy_tagged = excluded.subsidy_tagged;

  update public.classes set enrolled_slots = enrolled_slots + 1 where id = p_class;
  return 'OK';
end $$;

create or replace function public.cancel_enrollment(p_enrollment uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_class uuid;
begin
  update public.enrollments set status = 'CANCELLED'
   where id = p_enrollment and student_id = auth.uid() and status <> 'CANCELLED'
   returning class_id into v_class;
  if v_class is not null then
    update public.classes set enrolled_slots = greatest(enrolled_slots - 1, 0) where id = v_class;
  end if;
end $$;

-- ───────── Row Level Security ─────────
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_prerequisites enable row level security;
alter table public.course_completions enable row level security;
alter table public.classes enable row level security;
alter table public.enrollments enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.government_billing_reports enable row level security;

-- profiles: self-read; admin all; instructors read students in their classes
create policy profiles_self on public.profiles for select using (id = auth.uid());
create policy profiles_admin on public.profiles for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');
create policy profiles_instructor_roster on public.profiles for select using (
  public.auth_role() = 'INSTRUCTOR' and exists (
    select 1 from public.enrollments e join public.classes c on c.id = e.class_id
    where e.student_id = profiles.id and c.instructor_id = auth.uid()));

-- catalog: readable by any signed-in user; admin writes
create policy courses_read on public.courses for select using (auth.uid() is not null);
create policy courses_admin on public.courses for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');
create policy prereq_read on public.course_prerequisites for select using (auth.uid() is not null);
create policy prereq_admin on public.course_prerequisites for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');
create policy classes_read on public.classes for select using (auth.uid() is not null);
create policy classes_admin on public.classes for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');
create policy completions_own on public.course_completions for select using (student_id = auth.uid() or public.auth_role() = 'ADMIN');
create policy completions_admin on public.course_completions for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');

-- enrollments: students see own (writes only via RPC); instructors see their classes; admin all
create policy enroll_student_read on public.enrollments for select using (student_id = auth.uid());
create policy enroll_instructor_read on public.enrollments for select using (
  public.auth_role() = 'INSTRUCTOR' and exists (select 1 from public.classes c where c.id = class_id and c.instructor_id = auth.uid()));
create policy enroll_admin on public.enrollments for all using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');

-- attendance: instructor manages own classes; student reads own; admin reads all
create policy att_instructor on public.attendance_logs for all
  using (exists (select 1 from public.classes c where c.id = class_id and c.instructor_id = auth.uid()))
  with check (exists (select 1 from public.classes c where c.id = class_id and c.instructor_id = auth.uid()));
create policy att_student on public.attendance_logs for select using (student_id = auth.uid());
create policy att_admin on public.attendance_logs for select using (public.auth_role() = 'ADMIN');

create policy billing_admin on public.government_billing_reports for all
  using (public.auth_role() = 'ADMIN') with check (public.auth_role() = 'ADMIN');

create index on public.enrollments (class_id, status);
create index on public.attendance_logs (class_id, date);
