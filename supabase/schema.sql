-- English Space Web — Supabase schema (Postgres)
-- Run in Supabase Dashboard > SQL Editor. Enable Auth (email) first.
-- RLS draft: users can only read/write their own rows (auth.uid() = user_id).
-- Public content tables (words, passages) are read-only for anon users;
-- add them in the content-migration step.

-- 1. profiles: one row per auth user
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  level text default 'A1',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile write" on public.profiles
  for all using (auth.uid() = id);

-- 2. word_progress: per-user word familiarity (认人档案)
create table if not exists public.word_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null,
  familiarity text not null default 'unfamiliar' check (familiarity in ('unfamiliar','familiar','mastered')),
  updated_at timestamptz not null default now(),
  unique (user_id, word)
);
alter table public.word_progress enable row level security;
create policy "own word_progress" on public.word_progress
  for all using (auth.uid() = user_id);

-- 3. review_items: Ebbinghaus scheduling (intervals 0,1,2,4,7,15,30 days)
create table if not exists public.review_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('word','sentence','grammar','writing_word')),
  item_key text not null,
  step int not null default 0 check (step >= 0 and step <= 6),
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_key)
);
alter table public.review_items enable row level security;
create policy "own review_items" on public.review_items
  for all using (auth.uid() = user_id);

-- 4. mistakes: mistake book (错题本), leave after 2 consecutive correct
create table if not exists public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  question text not null,
  user_answer text,
  correct_answer text not null,
  cause text check (cause in ('meaning','grammar','careless','forgot')),
  consecutive_correct int not null default 0,
  source_url text,
  created_at timestamptz not null default now()
);
alter table public.mistakes enable row level security;
create policy "own mistakes" on public.mistakes
  for all using (auth.uid() = user_id);

-- 5. notes: Q&A notes / Socratic notes / Feynman outputs
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('qa','feynman','note')),
  title text,
  body text not null,
  ref_key text,
  created_at timestamptz not null default now()
);
alter table public.notes enable row level security;
create policy "own notes" on public.notes
  for all using (auth.uid() = user_id);

-- 6. outputs: saved learning outputs / check-ins
create table if not exists public.outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  ref_key text,
  body text,
  self_rating int check (self_rating between 1 and 5),
  created_at timestamptz not null default now()
);
alter table public.outputs enable row level security;
create policy "own outputs" on public.outputs
  for all using (auth.uid() = user_id);
