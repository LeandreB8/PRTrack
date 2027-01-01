-- Schéma PostgreSQL pour la synchronisation cloud optionnelle de PRTrack sur Supabase.
-- À copier-coller dans : Supabase > SQL Editor > New query > Run

create table if not exists public.athletes (
  id text primary key,
  first_name text not null,
  last_name text,
  nickname text,
  bodyweight_kg numeric,
  birth_year integer,
  sex text,
  height_cm numeric,
  arm_span_cm numeric,
  dominant_hand text,
  climbing_start_year integer,
  primary_discipline text,
  boulder_regular_grade text,
  boulder_max_grade text,
  route_regular_grade text,
  route_max_grade text,
  notes text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.exercises (
  id text primary key,
  name text not null,
  short_name text,
  category text not null,
  movement_group text not null,
  variant_label text,
  unit text not null,
  laterality text not null,
  weight_mode text not null,
  supports_reps_override boolean not null default false,
  protocol text not null default '',
  archived boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.measurements (
  id text primary key,
  athlete_id text not null references public.athletes(id) on delete cascade,
  exercise_id text not null references public.exercises(id) on delete cascade,
  date text not null,
  recorded_at timestamptz not null,
  value numeric,
  value_left numeric,
  value_right numeric,
  reps integer,
  bodyweight_snapshot_kg numeric,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_athletes_updated_at on public.athletes (updated_at);
create index if not exists idx_exercises_updated_at on public.exercises (updated_at);
create index if not exists idx_measurements_updated_at on public.measurements (updated_at);
create index if not exists idx_measurements_athlete_exercise_date
  on public.measurements (athlete_id, exercise_id, date);

-- Droits d'accès au schéma et aux tables pour la clé publique Supabase (anon / publishable).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.athletes, public.exercises, public.measurements to anon, authenticated;

-- Politiques d'accès sans compte (adapté pour un usage perso / groupe d'amis privé).
-- IMPORTANT : ne partagez l'URL de votre app et la clé qu'avec votre groupe d'amis.
alter table public.athletes enable row level security;
alter table public.exercises enable row level security;
alter table public.measurements enable row level security;

drop policy if exists "prtrack_public_athletes" on public.athletes;
create policy "prtrack_public_athletes" on public.athletes
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "prtrack_public_exercises" on public.exercises;
create policy "prtrack_public_exercises" on public.exercises
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "prtrack_public_measurements" on public.measurements;
create policy "prtrack_public_measurements" on public.measurements
  for all to anon, authenticated using (true) with check (true);
