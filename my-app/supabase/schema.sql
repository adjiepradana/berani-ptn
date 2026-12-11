-- =============================================================================
-- Berani PTN - Complete Supabase PostgreSQL Schema, Triggers & RLS Policies
-- =============================================================================
-- Run this script in Supabase SQL Editor (or via supabase db query).
-- Make sure pgcrypto is enabled (default in Supabase).

create extension if not exists "pgcrypto";

-- Dedicated unexposed schema for security-definer helper functions
create schema if not exists private;
revoke all on schema private from public;

-- =============================================================================
-- 1. TABLES
-- =============================================================================

-- 1.1 Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  nickname text,
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'admin')),
  education_status text check (education_status in ('Kelas 10', 'Kelas 11', 'Kelas 12', 'Gap Year', 'Semi-gap')),
  school_name text,
  city text,
  target_ptn_1 text,
  target_prodi_1 text,
  target_ptn_2 text,
  target_prodi_2 text,
  daily_target_minutes integer not null default 60 check (daily_target_minutes between 15 and 720),
  parental_consent_accepted boolean not null default false,
  parental_consent_at timestamptz,
  privacy_policy_accepted boolean not null default false,
  onboarding_completed boolean not null default false,
  subscription_status text not null default 'free' check (subscription_status in ('trial', 'free', 'premium')),
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  subscription_expires_at timestamptz,
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_streak_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_subscription_status on public.profiles (subscription_status);
create index if not exists idx_profiles_streak on public.profiles (current_streak desc);

-- 1.2 Lock-in Sessions
create table if not exists public.lock_in_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  status text not null default 'active' check (
    status in ('active', 'completed', 'aborted_tab_switch', 'aborted_afk', 'cancelled')
  ),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  afk_checks_passed integer not null default 0 check (afk_checks_passed >= 0),
  tab_switches integer not null default 0 check (tab_switches >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_lock_in_user_created on public.lock_in_sessions (user_id, created_at desc);
create index if not exists idx_lock_in_status on public.lock_in_sessions (status);

-- 1.3 Exam Packages
create table if not exists public.exam_packages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  type text not null check (type in ('diagnostic', 'tryout')),
  access_tier text not null default 'free' check (access_tier in ('free', 'trial', 'premium')),
  is_published boolean not null default false,
  subtest_durations jsonb not null default '{"PU": 30, "PPU": 15, "PBM": 25, "PK": 20, "LBI": 42, "LBE": 20, "PM": 43}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_exam_packages_published on public.exam_packages (is_published, type);
create index if not exists idx_exam_packages_created_by on public.exam_packages (created_by);

-- 1.4 Questions (Public/Student-safe fields ONLY)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.exam_packages(id) on delete cascade,
  order_index integer not null default 0,
  subtest text not null check (subtest in ('PU', 'PPU', 'PBM', 'PK', 'LBI', 'LBE', 'PM')),
  topic text not null,
  difficulty text not null default 'Sedang' check (difficulty in ('Mudah', 'Sedang', 'Sulit')),
  question_text text not null,
  image_url text,
  options jsonb not null,
  weight numeric(5,2) not null default 1.00 check (weight > 0),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_package_order on public.questions (package_id, order_index);
create index if not exists idx_questions_subtest on public.questions (subtest);

-- 1.5 Question Answers (Strictly separated from client access!)
create table if not exists public.question_answers (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D', 'E')),
  explanation_text text not null default '',
  updated_at timestamptz not null default now()
);

-- 1.6 Exam Attempts
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid not null references public.exam_packages(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  answers jsonb not null default '{}'::jsonb,
  flagged_questions jsonb not null default '[]'::jsonb,
  current_subtest text,
  subtest_remaining_seconds jsonb not null default '{}'::jsonb,
  score_total numeric(6,2),
  subtest_scores jsonb not null default '{}'::jsonb,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  empty_count integer not null default 0,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_exam_attempts_user_pkg on public.exam_attempts (user_id, package_id);
create index if not exists idx_exam_attempts_package on public.exam_attempts (package_id);
create index if not exists idx_exam_attempts_status on public.exam_attempts (status);

-- 1.7 Manual Payments
create table if not exists public.manual_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  admin_id uuid references public.profiles(id) on delete set null,
  package_name text not null,
  amount_idr integer not null default 0 check (amount_idr >= 0),
  duration_days integer not null check (duration_days > 0),
  expires_at timestamptz not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_manual_payments_user on public.manual_payments (user_id, created_at desc);
create index if not exists idx_manual_payments_admin on public.manual_payments (admin_id);

-- 1.8 App Settings
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

-- Seed default global settings
insert into public.app_settings (key, value, description)
values
  ('utbk_target_date', '"2027-05-03T08:00:00+07:00"'::jsonb, 'Tanggal target pelaksanaan UTBK-SNBT'),
  ('tab_switch_tolerance_seconds', '30'::jsonb, 'Toleransi detik pengguna boleh berpindah tab saat Lock-in'),
  ('daily_streak_min_minutes', '25'::jsonb, 'Minimum menit belajar harian untuk mempertahankan streak'),
  ('afk_check_interval_minutes', '25'::jsonb, 'Interval menit munculnya modal konfirmasi anti-AFK'),
  ('discord_invite_url', '"https://discord.gg/beraniptn"'::jsonb, 'URL undangan server Discord resmi'),
  ('whatsapp_group_url', '"https://chat.whatsapp.com/beraniptn"'::jsonb, 'URL undangan grup WhatsApp/Telegram komunitas'),
  ('admin_whatsapp_number', '"6281234567890"'::jsonb, 'Nomor WhatsApp Admin untuk konfirmasi pembayaran manual'),
  ('payment_info', '{"qris_label": "BERANI PTN OFFICIAL", "bank_name": "BCA", "account_number": "1234567890", "account_holder": "Berani Belajar Indonesia"}'::jsonb, 'Informasi QRIS dan rekening transfer manual'),
  ('lockin_schedule', '[{"day": "Senin & Rabu", "time": "19:30 - 21:00 WIB", "title": "Lock-in Bareng TPS & Penalaran"}, {"day": "Sabtu", "time": "09:00 - 11:30 WIB", "title": "Simulasi Tryout & Bedah Soal"}]'::jsonb, 'Jadwal sesi Lock-in Bareng komunitas')
on conflict (key) do nothing;

-- =============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- =============================================================================

-- 2.1 Admin check in private schema (never exposed via PostgREST)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- 2.2 Automatic updated_at trigger
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_exam_packages_updated_at on public.exam_packages;
create trigger set_exam_packages_updated_at
  before update on public.exam_packages
  for each row execute function public.handle_updated_at();

drop trigger if exists set_questions_updated_at on public.questions;
create trigger set_questions_updated_at
  before update on public.questions
  for each row execute function public.handle_updated_at();

drop trigger if exists set_question_answers_updated_at on public.question_answers;
create trigger set_question_answers_updated_at
  before update on public.question_answers
  for each row execute function public.handle_updated_at();

drop trigger if exists set_exam_attempts_updated_at on public.exam_attempts;
create trigger set_exam_attempts_updated_at
  before update on public.exam_attempts
  for each row execute function public.handle_updated_at();

drop trigger if exists set_app_settings_updated_at on public.app_settings;
create trigger set_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.handle_updated_at();

-- 2.3 Auto-create profile on Google / Auth sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    nickname,
    avatar_url,
    role,
    subscription_status
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(
      new.raw_user_meta_data ->> 'given_name',
      split_part(coalesce(new.raw_user_meta_data ->> 'full_name', new.email, 'Pejuang'), ' ', 1)
    ),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', ''),
    'student',
    'free'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 2.4 Guard protected columns on profiles so students CANNOT self-promote or fake subscription/XP
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jwt_role text := current_setting('request.jwt.claim.role', true);
begin
  -- Allow service_role (Server Actions with admin client) or database superuser/postgres
  if jwt_role = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  -- Allow verified admin users
  if private.is_admin() then
    return new;
  end if;

  -- Otherwise (authenticated student calling REST API directly): lock protected columns
  new.role := old.role;
  new.subscription_status := old.subscription_status;
  new.trial_started_at := old.trial_started_at;
  new.trial_ends_at := old.trial_ends_at;
  new.subscription_expires_at := old.subscription_expires_at;
  new.xp := old.xp;
  new.level := old.level;
  new.current_streak := old.current_streak;
  new.longest_streak := old.longest_streak;
  new.last_streak_date := old.last_streak_date;

  return new;
end;
$$;

drop trigger if exists guard_profile_sensitive_columns on public.profiles;
create trigger guard_profile_sensitive_columns
  before update on public.profiles
  for each row execute function public.protect_profile_sensitive_columns();

-- 2.5 Guard exam_attempts so students CANNOT forge scores or submit without Server Action
create or replace function public.protect_exam_attempt_scoring()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jwt_role text := current_setting('request.jwt.claim.role', true);
begin
  if jwt_role = 'service_role' or current_user in ('postgres', 'supabase_admin') or private.is_admin() then
    return new;
  end if;

  -- Students cannot modify already submitted attempts
  if old.status = 'submitted' then
    raise exception 'Submitted exam attempts cannot be modified';
  end if;

  -- Students cannot self-submit or set scores directly via client REST API
  new.status := old.status;
  new.score_total := old.score_total;
  new.subtest_scores := old.subtest_scores;
  new.correct_count := old.correct_count;
  new.wrong_count := old.wrong_count;
  new.empty_count := old.empty_count;
  new.submitted_at := old.submitted_at;

  return new;
end;
$$;

drop trigger if exists guard_exam_attempt_scoring on public.exam_attempts;
create trigger guard_exam_attempt_scoring
  before update on public.exam_attempts
  for each row execute function public.protect_exam_attempt_scoring();

-- =============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.lock_in_sessions enable row level security;
alter table public.exam_packages enable row level security;
alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.manual_payments enable row level security;
alter table public.app_settings enable row level security;

-- Profiles Policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  to authenticated
  using (private.is_admin());

drop policy if exists "Admins can update all profiles" on public.profiles;
create policy "Admins can update all profiles"
  on public.profiles for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Lock-in Sessions Policies
drop policy if exists "Users can view own lock_in_sessions" on public.lock_in_sessions;
create policy "Users can view own lock_in_sessions"
  on public.lock_in_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own lock_in_sessions" on public.lock_in_sessions;
create policy "Users can insert own lock_in_sessions"
  on public.lock_in_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own lock_in_sessions" on public.lock_in_sessions;
create policy "Users can update own lock_in_sessions"
  on public.lock_in_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins can view all lock_in_sessions" on public.lock_in_sessions;
create policy "Admins can view all lock_in_sessions"
  on public.lock_in_sessions for select
  to authenticated
  using (private.is_admin());

-- Exam Packages Policies
drop policy if exists "Authenticated users can view published packages" on public.exam_packages;
create policy "Authenticated users can view published packages"
  on public.exam_packages for select
  to authenticated
  using (is_published = true);

drop policy if exists "Admins can manage all exam_packages" on public.exam_packages;
create policy "Admins can manage all exam_packages"
  on public.exam_packages for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Questions Policies (never exposes correct_option/explanation_text since they live in question_answers)
drop policy if exists "Authenticated users can view verified questions of published packages" on public.questions;
create policy "Authenticated users can view verified questions of published packages"
  on public.questions for select
  to authenticated
  using (
    is_verified = true
    and exists (
      select 1
      from public.exam_packages ep
      where ep.id = package_id
        and ep.is_published = true
    )
  );

drop policy if exists "Admins can manage all questions" on public.questions;
create policy "Admins can manage all questions"
  on public.questions for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Question Answers Policies (STRICT: Admin only; Server Actions use service_role)
drop policy if exists "Admins only can manage question_answers" on public.question_answers;
create policy "Admins only can manage question_answers"
  on public.question_answers for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Exam Attempts Policies
drop policy if exists "Users can view own exam_attempts" on public.exam_attempts;
create policy "Users can view own exam_attempts"
  on public.exam_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own exam_attempts" on public.exam_attempts;
create policy "Users can insert own exam_attempts"
  on public.exam_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own exam_attempts" on public.exam_attempts;
create policy "Users can update own exam_attempts"
  on public.exam_attempts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins can view all exam_attempts" on public.exam_attempts;
create policy "Admins can view all exam_attempts"
  on public.exam_attempts for select
  to authenticated
  using (private.is_admin());

-- Manual Payments Policies
drop policy if exists "Users can view own manual_payments" on public.manual_payments;
create policy "Users can view own manual_payments"
  on public.manual_payments for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins can manage all manual_payments" on public.manual_payments;
create policy "Admins can manage all manual_payments"
  on public.manual_payments for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- App Settings Policies
drop policy if exists "Anyone can read app_settings" on public.app_settings;
create policy "Anyone can read app_settings"
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage app_settings" on public.app_settings;
create policy "Admins can manage app_settings"
  on public.app_settings for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- =============================================================================
-- 4. STORAGE BUCKET FOR QUESTION IMAGES
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('question-images', 'question-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can read question images" on storage.objects;
create policy "Public can read question images"
  on storage.objects for select
  to public
  using (bucket_id = 'question-images');

drop policy if exists "Admins can upload question images" on storage.objects;
create policy "Admins can upload question images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'question-images' and private.is_admin());

drop policy if exists "Admins can update question images" on storage.objects;
create policy "Admins can update question images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'question-images' and private.is_admin())
  with check (bucket_id = 'question-images' and private.is_admin());

drop policy if exists "Admins can delete question images" on storage.objects;
create policy "Admins can delete question images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'question-images' and private.is_admin());

-- =============================================================================
-- 5. AUTHENTICATED USER RPCs (Strict auth.uid() scoped, zero client bypass)
-- =============================================================================

-- 5.1 Complete Onboarding & auto-grant 7-day Trial once
create or replace function public.complete_onboarding(
  p_nickname text,
  p_education_status text,
  p_school_name text,
  p_city text,
  p_target_ptn_1 text,
  p_target_prodi_1 text,
  p_target_ptn_2 text,
  p_target_prodi_2 text,
  p_daily_target_minutes integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  existing_onboarded boolean;
  existing_trial_started timestamptz;
  existing_sub text;
  safe_minutes integer;
begin
  if uid is null then
    raise exception 'Unauthorized';
  end if;

  safe_minutes := least(720, greatest(15, coalesce(p_daily_target_minutes, 60)));

  select onboarding_completed, trial_started_at, subscription_status
  into existing_onboarded, existing_trial_started, existing_sub
  from public.profiles
  where id = uid;

  update public.profiles
  set
    nickname = trim(p_nickname),
    education_status = p_education_status,
    school_name = nullif(trim(coalesce(p_school_name, '')), ''),
    city = trim(p_city),
    target_ptn_1 = trim(p_target_ptn_1),
    target_prodi_1 = trim(p_target_prodi_1),
    target_ptn_2 = nullif(trim(coalesce(p_target_ptn_2, '')), ''),
    target_prodi_2 = nullif(trim(coalesce(p_target_prodi_2, '')), ''),
    daily_target_minutes = safe_minutes,
    parental_consent_accepted = true,
    parental_consent_at = now(),
    privacy_policy_accepted = true,
    onboarding_completed = true,
    subscription_status = case
      when coalesce(existing_onboarded, false) = false
        and existing_trial_started is null
        and coalesce(existing_sub, 'free') <> 'premium'
      then 'trial'
      else subscription_status
    end,
    trial_started_at = case
      when coalesce(existing_onboarded, false) = false
        and existing_trial_started is null
        and coalesce(existing_sub, 'free') <> 'premium'
      then now()
      else trial_started_at
    end,
    trial_ends_at = case
      when coalesce(existing_onboarded, false) = false
        and existing_trial_started is null
        and coalesce(existing_sub, 'free') <> 'premium'
      then now() + interval '7 days'
      else trial_ends_at
    end
  where id = uid;
end;
$$;

revoke all on function public.complete_onboarding(text, text, text, text, text, text, text, text, integer) from public, anon;
grant execute on function public.complete_onboarding(text, text, text, text, text, text, text, text, integer) to authenticated;

-- 5.2 Finish Lock-in Session, compute XP & update Daily Streak
create or replace function public.finish_lock_in_session(
  p_session_id uuid,
  p_subject text,
  p_duration_seconds integer,
  p_status text,
  p_afk_checks_passed integer,
  p_tab_switches integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  safe_dur integer;
  mins integer;
  v_xp_earned integer := 0;
  streak_min_minutes integer := 25;
  cur_xp integer;
  cur_streak integer;
  cur_longest integer;
  cur_last_date date;
  new_xp integer;
  new_level integer;
  new_streak integer;
  new_longest integer;
  today_jkt date := (now() at time zone 'Asia/Jakarta')::date;
  yesterday_jkt date := ((now() at time zone 'Asia/Jakarta')::date - 1);
  start_of_day timestamptz;
  today_total_mins integer := 0;
  streak_updated boolean := false;
begin
  if uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_status not in ('completed', 'aborted_tab_switch', 'aborted_afk', 'cancelled') then
    raise exception 'Invalid status';
  end if;

  safe_dur := least(43200, greatest(0, coalesce(p_duration_seconds, 0)));
  mins := floor(safe_dur / 60.0)::integer;

  if p_status = 'completed' and mins >= 1 then
    v_xp_earned := mins * 10 + case when mins >= 25 then 25 else 0 end;
  end if;

  if p_session_id is not null then
    update public.lock_in_sessions
    set
      ended_at = now(),
      duration_seconds = safe_dur,
      status = p_status,
      xp_earned = v_xp_earned,
      afk_checks_passed = greatest(0, coalesce(p_afk_checks_passed, 0)),
      tab_switches = greatest(0, coalesce(p_tab_switches, 0))
    where id = p_session_id
      and user_id = uid;
  else
    insert into public.lock_in_sessions (
      user_id, subject, started_at, ended_at, duration_seconds, status,
      xp_earned, afk_checks_passed, tab_switches
    ) values (
      uid, coalesce(p_subject, 'Umum'), now(), now(), safe_dur, p_status,
      v_xp_earned, greatest(0, coalesce(p_afk_checks_passed, 0)), greatest(0, coalesce(p_tab_switches, 0))
    );
  end if;

  select coalesce((value)::text::integer, 25)
  into streak_min_minutes
  from public.app_settings
  where key = 'daily_streak_min_minutes';

  select xp, current_streak, longest_streak, last_streak_date
  into cur_xp, cur_streak, cur_longest, cur_last_date
  from public.profiles
  where id = uid;

  new_xp := coalesce(cur_xp, 0) + v_xp_earned;
  new_level := floor(new_xp / 250.0)::integer + 1;
  new_streak := coalesce(cur_streak, 0);
  new_longest := coalesce(cur_longest, 0);

  if p_status = 'completed' then
    start_of_day := (today_jkt::timestamp at time zone 'Asia/Jakarta');
    select coalesce(floor(sum(duration_seconds) / 60.0)::integer, 0)
    into today_total_mins
    from public.lock_in_sessions
    where user_id = uid
      and status = 'completed'
      and created_at >= start_of_day;

    if today_total_mins >= coalesce(streak_min_minutes, 25) and (cur_last_date is null or cur_last_date <> today_jkt) then
      if cur_last_date = yesterday_jkt then
        new_streak := coalesce(cur_streak, 0) + 1;
      else
        new_streak := 1;
      end if;
      new_longest := greatest(new_longest, new_streak);
      cur_last_date := today_jkt;
      streak_updated := true;
    end if;
  end if;

  update public.profiles
  set
    xp = new_xp,
    level = new_level,
    current_streak = new_streak,
    longest_streak = new_longest,
    last_streak_date = cur_last_date
  where id = uid;

  return jsonb_build_object(
    'xpEarned', v_xp_earned,
    'newXp', new_xp,
    'newLevel', new_level,
    'newStreak', new_streak,
    'streakUpdated', streak_updated
  );
end;
$$;

revoke all on function public.finish_lock_in_session(uuid, text, integer, text, integer, integer) from public, anon;
grant execute on function public.finish_lock_in_session(uuid, text, integer, text, integer, integer) to authenticated;

-- 5.3 Server-side Exam Grading RPC (never exposes question_answers to client during exam)
create or replace function public.submit_exam_attempt(
  p_attempt_id uuid,
  p_answers jsonb,
  p_flagged_questions jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  v_attempt public.exam_attempts%rowtype;
  v_correct_count integer := 0;
  v_wrong_count integer := 0;
  v_empty_count integer := 0;
  v_subtest_scores jsonb := '{}'::jsonb;
  v_sub record;
  v_score_sum numeric := 0;
  v_sub_count integer := 0;
  v_total_score numeric := 200;
  v_cur_xp integer;
  v_new_xp integer;
  v_new_level integer;
begin
  if uid is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_attempt
  from public.exam_attempts
  where id = p_attempt_id
    and user_id = uid;

  if not found then
    raise exception 'Attempt not found';
  end if;

  if v_attempt.status = 'submitted' then
    return v_attempt.id;
  end if;

  select
    coalesce(count(*) filter (where coalesce(p_answers ->> q.id::text, '') = ''), 0)::integer,
    coalesce(count(*) filter (where coalesce(p_answers ->> q.id::text, '') <> '' and qa.correct_option is not null and (p_answers ->> q.id::text) = qa.correct_option), 0)::integer,
    coalesce(count(*) filter (where coalesce(p_answers ->> q.id::text, '') <> '' and (qa.correct_option is null or (p_answers ->> q.id::text) <> qa.correct_option)), 0)::integer
  into v_empty_count, v_correct_count, v_wrong_count
  from public.questions q
  left join public.question_answers qa on qa.question_id = q.id
  where q.package_id = v_attempt.package_id
    and q.is_verified = true;

  for v_sub in
    select
      q.subtest,
      count(*)::integer as total_cnt,
      count(*) filter (where coalesce(p_answers ->> q.id::text, '') <> '' and qa.correct_option is not null and (p_answers ->> q.id::text) = qa.correct_option)::integer as correct_cnt,
      count(*) filter (where coalesce(p_answers ->> q.id::text, '') <> '' and (qa.correct_option is null or (p_answers ->> q.id::text) <> qa.correct_option))::integer as wrong_cnt,
      count(*) filter (where coalesce(p_answers ->> q.id::text, '') = '')::integer as empty_cnt,
      coalesce(sum(case when coalesce(p_answers ->> q.id::text, '') <> '' and qa.correct_option is not null and (p_answers ->> q.id::text) = qa.correct_option then coalesce(q.weight, 1) else 0 end), 0) as earned_w,
      coalesce(sum(coalesce(q.weight, 1)), 0) as max_w
    from public.questions q
    left join public.question_answers qa on qa.question_id = q.id
    where q.package_id = v_attempt.package_id
      and q.is_verified = true
    group by q.subtest
  loop
    declare
      v_ratio numeric := case when v_sub.max_w > 0 then v_sub.earned_w / v_sub.max_w else 0 end;
      v_scaled integer := round(200 + v_ratio * 800)::integer;
      v_acc integer := case when v_sub.total_cnt > 0 then round((v_sub.correct_cnt::numeric / v_sub.total_cnt) * 100)::integer else 0 end;
    begin
      v_subtest_scores := v_subtest_scores || jsonb_build_object(
        v_sub.subtest,
        jsonb_build_object(
          'subtest', v_sub.subtest,
          'total', v_sub.total_cnt,
          'correct', v_sub.correct_cnt,
          'wrong', v_sub.wrong_cnt,
          'empty', v_sub.empty_cnt,
          'score', v_scaled,
          'accuracy', v_acc
        )
      );
      v_score_sum := v_score_sum + v_scaled;
      v_sub_count := v_sub_count + 1;
    end;
  end loop;

  if v_sub_count > 0 then
    v_total_score := round(v_score_sum / v_sub_count)::numeric;
  end if;

  update public.exam_attempts
  set
    status = 'submitted',
    answers = coalesce(p_answers, '{}'::jsonb),
    flagged_questions = coalesce(p_flagged_questions, '[]'::jsonb),
    score_total = v_total_score,
    subtest_scores = v_subtest_scores,
    correct_count = v_correct_count,
    wrong_count = v_wrong_count,
    empty_count = v_empty_count,
    submitted_at = now()
  where id = v_attempt.id
    and user_id = uid;

  select xp into v_cur_xp from public.profiles where id = uid;
  v_new_xp := coalesce(v_cur_xp, 0) + 100;
  v_new_level := floor(v_new_xp / 250.0)::integer + 1;

  update public.profiles
  set xp = v_new_xp, level = v_new_level
  where id = uid;

  return v_attempt.id;
end;
$$;

revoke all on function public.submit_exam_attempt(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.submit_exam_attempt(uuid, jsonb, jsonb) to authenticated;

-- 5.4 Post-submission Answer & Explanation Reader (enforces 3-question Free paywall)
create or replace function public.get_exam_result_explanations(p_attempt_id uuid)
returns table (
  question_id uuid,
  correct_option text,
  explanation_text text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  v_attempt public.exam_attempts%rowtype;
  v_prof public.profiles%rowtype;
  v_has_full boolean := false;
begin
  if uid is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_attempt from public.exam_attempts where id = p_attempt_id;
  if not found then
    return;
  end if;

  select * into v_prof from public.profiles where id = uid;
  if v_attempt.user_id <> uid and coalesce(v_prof.role, 'student') <> 'admin' then
    raise exception 'Forbidden';
  end if;

  if v_attempt.status <> 'submitted' then
    return;
  end if;

  v_has_full := coalesce(v_prof.role, 'student') = 'admin'
    or (v_prof.subscription_status = 'premium' and (v_prof.subscription_expires_at is null or v_prof.subscription_expires_at > now()))
    or (v_prof.subscription_status = 'trial' and v_prof.trial_ends_at is not null and v_prof.trial_ends_at > now());

  return query
  with ordered_q as (
    select
      q.id,
      row_number() over (order by q.order_index asc) as rn
    from public.questions q
    where q.package_id = v_attempt.package_id
      and q.is_verified = true
  )
  select
    oq.id as question_id,
    qa.correct_option,
    qa.explanation_text
  from ordered_q oq
  join public.question_answers qa on qa.question_id = oq.id
  where v_has_full or oq.rn <= 3;
end;
$$;

revoke all on function public.get_exam_result_explanations(uuid) from public, anon;
grant execute on function public.get_exam_result_explanations(uuid) to authenticated;
