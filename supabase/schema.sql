-- English Space Web — Supabase schema (Postgres)
-- Run in Supabase Dashboard > SQL Editor. Enable Auth (email) first.
-- IMPORTANT (manual step, NOT verified by this repo's authors): go to
-- Supabase Dashboard → Authentication → Providers and confirm Email is
-- enabled. If it is not enabled, sign-up / sign-in will fail. This repo
-- has no Dashboard access, so Email-enabled status is unverified — see
-- README "Auth / Email 未核实项".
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

-- 7. progress: per-user lesson checkmarks (课程打卡: g-*/p-*/e-* lesson keys)
create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  pillar text,
  done boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (user_id, key)
);
alter table public.progress enable row level security;
create policy "own progress" on public.progress
  for all using (auth.uid() = user_id);

-- 8. daily_content: one row per generated item per day (daily 07:30 pipeline).
-- Written only by the cron route with the service-role key (RLS bypass);
-- anon/authenticated users may read published rows.
-- kind 'interest' is the daily interest-reading chapter record (2026-12-02
-- 起每日一章，lib/interest-daily)：只记当天 {workId, chapter}，不生成
-- 文本、不写 content_history、不合成音频。线上库若由旧版 schema 建表，
-- 须先跑一次迁移再让 cron 写 interest，否则本步写失败（cron 会记进
-- detail.interest、不影响其余七种；页面按日期兜底，阅读不受影响）：
--   alter table public.daily_content drop constraint daily_content_kind_check;
--   alter table public.daily_content add constraint daily_content_kind_check
--     check (kind in ('ramp','daily3','long','writing','interest'));
-- kind 'nonfic' / 'bookrec-story' / 'bookrec-nonfic' 是 2026-12-02
-- 新增的每日种类（兴趣阅读里的非虚构和商业写作每天新出一篇，书单
-- 推荐每天新出两本：一本 BL 小说 + 一本非虚构写作，见
-- lib/daily-gen/pools.ts 的 NONFIC_POOL / BOOKREC_STORY_POOL /
-- BOOKREC_NONFIC_POOL）。线上库同样须跑一次迁移再让 cron 写这三类，
-- 否则写失败、该种当天不发布：
--   alter table public.daily_content drop constraint daily_content_kind_check;
--   alter table public.daily_content add constraint daily_content_kind_check
--     check (kind in ('ramp','daily3','long','writing','interest','nonfic','bookrec-story','bookrec-nonfic'));
-- 注意：以上两条迁移 SQL 截至 2026-12-02 均未在线上库跑过（线上库
-- 由旧版 schema 建表）；跑之前 cron 的 interest / nonfic /
-- bookrec-story / bookrec-nonfic 四步都会写失败、记进 daily_jobs，
-- 七种里的其余种不受影响。
create table if not exists public.daily_content (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  kind text not null check (kind in ('ramp','daily3','long','writing','interest','nonfic','bookrec-story','bookrec-nonfic')),
  level text,
  title text,
  payload jsonb not null,
  audio jsonb not null default '{}'::jsonb,
  used_topics text[] not null default '{}',
  used_words text[] not null default '{}',
  status text not null default 'published' check (status in ('published','failed')),
  created_at timestamptz not null default now(),
  unique (date, kind)
);
alter table public.daily_content enable row level security;
create policy "public read published daily_content" on public.daily_content
  for select using (status = 'published');

-- 9. content_history: dedup ledger — one row per published item, keyed by
-- sentence fingerprint (SHA-256 of normalised text). The cron route checks
-- this table (plus daily_content used_topics/used_words) before publishing.
create table if not exists public.content_history (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  fingerprint text not null unique,
  theme text,
  words text[] not null default '{}',
  date date not null,
  created_at timestamptz not null default now()
);
alter table public.content_history enable row level security;
-- No public policy: only the service-role cron route reads/writes this table.

-- 10. daily_jobs: cron run log (one row per day). Success is silent (no
-- notification); failures/partials are listed on /daily via
-- /api/daily/jobs. Only the service-role cron route writes this table.
create table if not exists public.daily_jobs (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  status text not null check (status in ('ok','partial','failed')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.daily_jobs enable row level security;
-- No public policy: only the service-role cron route reads/writes this table.

-- 11. site_stats: footer visitor counter (2026-12-02 user request).
-- Single row (id = 1), cumulative count shown in the footer ("访问人数").
-- Counting rule: one count per browser per day (the footer component posts
-- to /api/visit at most once per local day, localStorage flag), so the
-- number is closer to "人数" than raw PV. Same SQL as
-- supabase/site-stats.sql (run either one; re-runnable).
create table if not exists public.site_stats (
  id int primary key,
  visits bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.site_stats enable row level security;
drop policy if exists "public read site_stats" on public.site_stats;
create policy "public read site_stats" on public.site_stats
  for select using (true);

-- Atomic increment, called by /api/visit (anon). SECURITY DEFINER so it
-- can write despite RLS (no public write policy on purpose).
create or replace function public.increment_site_visits()
returns bigint
language plpgsql
security definer
as $$
declare
  v bigint;
begin
  insert into public.site_stats (id, visits) values (1, 1)
    on conflict (id) do update
      set visits = public.site_stats.visits + 1, updated_at = now()
    returning visits into v;
  return v;
end;
$$;
