-- Optional Supabase schema for Mapster anonymous round telemetry and stats.
-- No personal information (PII) is stored. Safe Space host manages identity externally.

create table if not exists public.mapster_rounds (
  id uuid primary key default gen_random_uuid(),
  round_id text not null unique,
  mode text not null check (mode in ('global', 'national')),
  place_id text not null,
  score integer not null check (score >= 0 and score <= 100),
  main_solved boolean not null default false,
  guess_count integer not null default 0 check (guess_count >= 0 and guess_count <= 6),
  bonus_correct_count integer not null default 0 check (bonus_correct_count >= 0 and bonus_correct_count <= 7),
  best_streak integer not null default 0 check (best_streak >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_mapster_rounds_mode_created
  on public.mapster_rounds (mode, created_at desc);

alter table public.mapster_rounds enable row level security;

-- Allow anonymous inserts of valid non-PII round records
create policy "Allow anonymous insert of mapster rounds"
  on public.mapster_rounds
  for insert
  to anon, authenticated
  with check (score >= 0 and score <= 100 and guess_count >= 0 and guess_count <= 6);

-- Allow reading aggregate-friendly round rows
create policy "Allow public read of mapster rounds"
  on public.mapster_rounds
  for select
  to anon, authenticated
  using (true);
