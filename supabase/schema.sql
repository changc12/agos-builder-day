-- AGoS Builder Day schema. Paste into the Supabase SQL editor and run once.
-- DEMO ONLY: the policies below let anyone holding the anon key read and write
-- every row. Replace them with auth-scoped policies before real players use this.

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  days_per_week int,
  equipment jsonb not null default '[]'::jsonb,
  cardio_machine text,
  directive text,
  body_comp_goal text,
  created_at timestamptz not null default now()
);

create table if not exists public.trial_results (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  trial text not null,
  value jsonb,                      -- null when the trial was skipped or stopped for pain
  pain boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stats (
  player_id uuid not null references public.players (id) on delete cascade,
  stat text not null,
  rank text,                        -- E to S, null when unknown
  status text not null,             -- estimated | sealed | untested | pain | baseline
  primary key (player_id, stat)
);

create index if not exists trial_results_player_idx on public.trial_results (player_id);

alter table public.players enable row level security;
alter table public.trial_results enable row level security;
alter table public.stats enable row level security;

-- players: insert after the assessment, update when the directive is chosen.
drop policy if exists "demo anon select players" on public.players;
drop policy if exists "demo anon insert players" on public.players;
drop policy if exists "demo anon update players" on public.players;
create policy "demo anon select players" on public.players for select to anon using (true);
create policy "demo anon insert players" on public.players for insert to anon with check (true);
create policy "demo anon update players" on public.players for update to anon using (true) with check (true);

drop policy if exists "demo anon select trial_results" on public.trial_results;
drop policy if exists "demo anon insert trial_results" on public.trial_results;
create policy "demo anon select trial_results" on public.trial_results for select to anon using (true);
create policy "demo anon insert trial_results" on public.trial_results for insert to anon with check (true);

drop policy if exists "demo anon select stats" on public.stats;
drop policy if exists "demo anon insert stats" on public.stats;
create policy "demo anon select stats" on public.stats for select to anon using (true);
create policy "demo anon insert stats" on public.stats for insert to anon with check (true);
