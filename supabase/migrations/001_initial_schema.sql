-- PANA SST - esquema inicial para Supabase PostgreSQL
-- Ejecutar en Supabase SQL Editor. Revisar y ajustar roles antes de producción.
create extension if not exists pgcrypto;

create type public.app_role as enum ('admin','worker');
create type public.certificate_status as enum ('valid','revoked');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  dni varchar(20) unique not null,
  full_name text not null,
  site text not null,
  job_title text,
  role public.app_role not null default 'worker',
  created_at timestamptz not null default now()
);

create table public.trainings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  duration_hours numeric(5,2) not null check (duration_hours > 0),
  passing_score numeric(5,2) not null default 14 check (passing_score between 0 and 20),
  max_attempts int not null default 2 check (max_attempts > 0),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  training_id uuid not null references public.trainings(id) on delete cascade,
  question_text text not null,
  options jsonb not null,
  correct_option smallint not null check (correct_option between 0 and 9),
  points numeric(5,2) not null default 2,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(options) = 'array')
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles(id),
  training_id uuid not null references public.trainings(id),
  attempt_number int not null check (attempt_number > 0),
  score numeric(5,2) not null check (score between 0 and 20),
  correct_answers int not null,
  total_questions int not null,
  passed boolean not null,
  answers jsonb not null,
  submitted_at timestamptz not null default now(),
  unique(worker_id, training_id, attempt_number)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  attempt_id uuid not null unique references public.assessment_attempts(id),
  worker_id uuid not null references public.profiles(id),
  training_id uuid not null references public.trainings(id),
  issued_at timestamptz not null default now(),
  status public.certificate_status not null default 'valid',
  pdf_path text,
  revoked_at timestamptz,
  revoked_reason text
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles(id),
  training_id uuid not null references public.trainings(id),
  attended boolean not null default false,
  evidence_path text,
  recorded_by uuid references public.profiles(id),
  recorded_at timestamptz not null default now(),
  unique(worker_id, training_id)
);

create index idx_attempts_worker on public.assessment_attempts(worker_id);
create index idx_attempts_training on public.assessment_attempts(training_id);
create index idx_certificates_worker on public.certificates(worker_id);
create index idx_certificates_code on public.certificates(code);

-- Seguridad: activar RLS. Las políticas definitivas se deben desplegar junto
-- con la autenticación y las funciones de backend. No habilitar acceso público
-- de escritura a tablas de respuestas, notas o certificados.
alter table public.profiles enable row level security;
alter table public.trainings enable row level security;
alter table public.questions enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.certificates enable row level security;
alter table public.attendance enable row level security;

-- Esta función ayuda a las políticas a identificar administradores.
create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Políticas de lectura básicas. La escritura debe realizarse mediante Edge Functions
-- con validación de identidad, permisos, intentos y puntuación.
create policy "profiles self or admin read" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());

create policy "published trainings read" on public.trainings
for select to authenticated using (is_published = true or public.is_admin());

create policy "admin manage trainings" on public.trainings
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin manage questions" on public.questions
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "worker reads own attempts or admin" on public.assessment_attempts
for select to authenticated using (worker_id = auth.uid() or public.is_admin());

create policy "worker reads own certificates or admin" on public.certificates
for select to authenticated using (worker_id = auth.uid() or public.is_admin());

create policy "admin manage attendance" on public.attendance
for all to authenticated using (public.is_admin()) with check (public.is_admin());
