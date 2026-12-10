-- ComplyDesk validation survey: Supabase schema
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to re-run: every statement is idempotent.

-- 1. Responses table ---------------------------------------------------------
create table if not exists public.survey_responses (
  id             uuid primary key,                       -- generated in the browser so a retry cannot create a duplicate
  created_at     timestamptz not null default now(),
  consent        boolean not null check (consent = true),
  source         text check (char_length(source) <= 60),  -- optional ?src= tag from the survey link (e.g. whatsapp, email, prospect-07)

  -- Section 1: About your practice
  clients        text not null check (char_length(clients) <= 100),
  services       text[] not null default '{}' check (cardinality(services) <= 20),

  -- Section 2: Deadlines and chasing clients
  missed         text not null check (char_length(missed) <= 100),
  stress         text[] not null default '{}' check (cardinality(stress) <= 2),
  chasing_hours  text not null check (char_length(chasing_hours) <= 100),
  tracking       text[] not null default '{}' check (cardinality(tracking) <= 20),

  -- Section 3: Tools and budget
  tools          text[] not null default '{}' check (cardinality(tools) <= 20),
  prevent        text check (char_length(prevent) <= 2000),
  price          text not null check (char_length(price) <= 100),

  -- Section 4: Next step
  pilot          text not null check (char_length(pilot) <= 100),
  contact_name   text check (char_length(contact_name) <= 120),
  contact_firm   text check (char_length(contact_firm) <= 160),
  contact_how    text check (char_length(contact_how) <= 160)
);

create index if not exists survey_responses_created_at_idx
  on public.survey_responses (created_at desc);

-- 2. Admins who may read and delete responses -------------------------------
-- Only people listed here can see results. Add rows from the SQL editor (see SETUP.md).
create table if not exists public.survey_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  added_at   timestamptz not null default now()
);

-- Helper used by the policies and by admin.html to check access.
create or replace function public.is_survey_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.survey_admins where user_id = auth.uid());
$$;

-- 3. Row level security ------------------------------------------------------
alter table public.survey_responses enable row level security;
alter table public.survey_admins    enable row level security;   -- no policies: not reachable from the browser

-- Least privilege: remove the broad default grants, then add only what is needed.
revoke all on public.survey_responses from anon, authenticated;
revoke all on public.survey_admins    from anon, authenticated;
grant insert          on public.survey_responses to anon, authenticated;
grant select, delete  on public.survey_responses to authenticated;

revoke all on function public.is_survey_admin() from public, anon;
grant execute on function public.is_survey_admin() to authenticated;

-- Anyone with the survey link can add a response (but never read one back).
drop policy if exists "survey: anyone can submit" on public.survey_responses;
create policy "survey: anyone can submit"
  on public.survey_responses
  for insert
  to anon, authenticated
  with check (consent = true);

-- Only admins can read responses.
drop policy if exists "survey: admins can read" on public.survey_responses;
create policy "survey: admins can read"
  on public.survey_responses
  for select
  to authenticated
  using ((select public.is_survey_admin()));

-- Only admins can delete responses (POPIA deletion requests).
drop policy if exists "survey: admins can delete" on public.survey_responses;
create policy "survey: admins can delete"
  on public.survey_responses
  for delete
  to authenticated
  using ((select public.is_survey_admin()));
